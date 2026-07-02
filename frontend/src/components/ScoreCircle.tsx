'use client';

import React, { useEffect, useState } from 'react';
import styles from './ScoreCircle.module.css';

interface ScoreCircleProps {
  score: number;
  size?: number;
  label?: string;
}

export const ScoreCircle = ({ score, size = 120, label }: ScoreCircleProps) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  
  useEffect(() => {
    // Small delay for animation
    const timer = setTimeout(() => {
      setAnimatedScore(score);
    }, 100);
    return () => clearTimeout(timer);
  }, [score]);

  const strokeWidth = Math.max(size * 0.08, 4);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;
  
  const getColorClass = () => {
    if (score >= 70) return styles.scoreGreen;
    if (score >= 40) return styles.scoreOrange;
    return styles.scoreRed;
  };

  return (
    <div className={styles.container} style={{ width: size }}>
      <div className={styles.svgContainer} style={{ width: size, height: size }}>
        <svg
          className={styles.svg}
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          {/* Background circle */}
          <circle
            className={styles.circleBg}
            strokeWidth={strokeWidth}
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
          {/* Progress circle */}
          <circle
            className={`${styles.circleProgress} ${getColorClass()}`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
            style={{ transition: 'stroke-dashoffset 1s ease-out' }}
          />
        </svg>
        <div className={styles.scoreText}>
          <span className={styles.number}>{score}</span>
        </div>
      </div>
      {label && <div className={styles.label}>{label}</div>}
    </div>
  );
};
