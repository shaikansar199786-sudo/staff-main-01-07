import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

export const useCleaningLock = () => {
  const { userData } = useAuth();
  const [isLocked, setIsLocked] = useState(false);
  const [loadingLock, setLoadingLock] = useState(true);

  useEffect(() => {
    if (!userData) {
      setIsLocked(false);
      setLoadingLock(false);
      return;
    }

    // Only receptionists need to upload cleaning photos
    if (userData.role !== 'receptionist') {
      setIsLocked(false);
      setLoadingLock(false);
      return;
    }

    const branchId = userData.branchId || userData.branchName;
    if (!branchId) {
      setLoadingLock(false);
      return;
    }

    // Listen to branch settings to get the override date
    const unsubSettings = onSnapshot(doc(db, 'branch_settings', branchId), async (docSnap) => {
      const overrideDateStr = docSnap.exists() ? docSnap.data().overrideCleaningDate : null;

      // Helper to get current week's Sunday (start) and Saturday (end)
      const getWeekRange = (d) => {
        const date = new Date(d);
        date.setHours(0,0,0,0);
        const day = date.getDay();
        const sunday = new Date(date);
        sunday.setDate(date.getDate() - day);
        const saturday = new Date(sunday);
        saturday.setDate(sunday.getDate() + 6);
        return { start: sunday, end: saturday };
      };

      const today = new Date();
      today.setHours(0,0,0,0);
      const { start: weekStart, end: weekEnd } = getWeekRange(today);

      // Default target is Thursday (day 4)
      let targetDate = new Date(weekStart);
      targetDate.setDate(weekStart.getDate() + 4);

      // If override is in the current week, use it
      if (overrideDateStr) {
        const oDate = new Date(overrideDateStr);
        oDate.setHours(0,0,0,0);
        if (oDate >= weekStart && oDate <= weekEnd) {
          targetDate = oDate;
        }
      }

      // If today is on or before the target date, no lockout
      if (today <= targetDate) {
        setIsLocked(false);
        setLoadingLock(false);
        return;
      }

      // Check if there is an upload on or after the target date
      try {
        const logsRef = collection(db, 'cleaning_logs');
        const q = query(
          logsRef, 
          where('branchId', '==', branchId)
        );
        
        // Listen to logs so it unlocks immediately when uploaded
        const unsubLogs = onSnapshot(q, (logsSnap) => {
          const uploadsThisWeek = logsSnap.docs.filter(docSnap => {
            const data = docSnap.data();
            const logTimestamp = data.timestamp?.toDate ? data.timestamp.toDate() : (data.timestamp ? new Date(data.timestamp) : null);
            return logTimestamp && logTimestamp >= targetDate;
          });

          if (uploadsThisWeek.length === 0) {
            setIsLocked(true); // No upload found since the start of the cleaning day
          } else {
            setIsLocked(false); // Upload found!
          }
          setLoadingLock(false);
        }, (err) => {
          console.error("Error listening to cleaning logs:", err);
          setLoadingLock(false);
        });

        return () => unsubLogs();

      } catch (err) {
        console.error("Error fetching cleaning logs:", err);
        setLoadingLock(false);
      }
    });

    return () => unsubSettings();
  }, [userData]);

  return { isLocked, loadingLock };
};
