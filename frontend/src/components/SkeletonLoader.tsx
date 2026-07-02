'use client';

import React from 'react';
import styles from './SkeletonLoader.module.css';

interface SkeletonLoaderProps {
  variant?: 'card' | 'table' | 'text' | 'circle';
  count?: number;
}

export const SkeletonLoader = ({ variant = 'text', count = 1 }: SkeletonLoaderProps) => {
  const items = Array.from({ length: count }, (_, i) => i);

  if (variant === 'table') {
    return (
      <div className={styles.table}>
        <div className={styles.tableHeader}>
          <div className={styles.shimmer} style={{ height: '24px', width: '100%' }} />
        </div>
        {items.map((i) => (
          <div key={i} className={styles.tableRow}>
            <div className={styles.shimmer} style={{ height: '20px', width: '20%' }} />
            <div className={styles.shimmer} style={{ height: '20px', width: '40%' }} />
            <div className={styles.shimmer} style={{ height: '20px', width: '20%' }} />
            <div className={styles.shimmer} style={{ height: '20px', width: '10%' }} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {items.map((i) => (
        <div 
          key={i} 
          className={`${styles.shimmer} ${styles[variant]}`} 
        />
      ))}
    </>
  );
};
