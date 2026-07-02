'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { apiGet } from '@/lib/api';
import { AnalysisResponseDto, CvResponseDto, JobResponseDto } from '@/lib/types';
import { ScoreCircle } from '@/components/ScoreCircle';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';
import styles from './dashboard.module.css';

export default function DashboardPage() {
  const { user } = useAuth();
  
  const [cvs, setCvs] = useState<CvResponseDto[]>([]);
  const [jobs, setJobs] = useState<JobResponseDto[]>([]);
  const [analyses, setAnalyses] = useState<AnalysisResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cvsData, jobsData, analysesData] = await Promise.all([
          apiGet<CvResponseDto[]>('/cvs'),
          apiGet<JobResponseDto[]>('/jobs'),
          apiGet<AnalysisResponseDto[]>('/analyses')
        ]);
        setCvs(cvsData);
        setJobs(jobsData);
        setAnalyses(analysesData);
      } catch (error) {
        console.error('Dashboard data error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('tr-TR', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  };

  const recentAnalyses = analyses.slice(0, 5);

  return (
    <div className={styles.container}>
      <div className={styles.welcome}>
        <h1 className={styles.title}>
          Hoş Geldiniz, <span className="gradient-text">{user?.fullName}</span>! 👋
        </h1>
        <p className={styles.subtitle}>CV analiz platformunuza genel bakış</p>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📄</div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>{loading ? <SkeletonLoader variant="text" /> : cvs.length}</div>
            <div className={styles.statLabel}>Toplam CV</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>💼</div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>{loading ? <SkeletonLoader variant="text" /> : jobs.length}</div>
            <div className={styles.statLabel}>Toplam İlan</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📊</div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>{loading ? <SkeletonLoader variant="text" /> : analyses.length}</div>
            <div className={styles.statLabel}>Toplam Analiz</div>
          </div>
        </div>
      </div>

      <div className={styles.actionsGrid}>
        <Link href="/cvs/new" className={`${styles.actionBtn} ${styles.actionCyan}`}>
          <span className={styles.actionIcon}>➕</span>
          <span>Yeni CV Ekle</span>
        </Link>
        <Link href="/jobs/new" className={`${styles.actionBtn} ${styles.actionViolet}`}>
          <span className={styles.actionIcon}>➕</span>
          <span>Yeni İlan Ekle</span>
        </Link>
        <Link href="/analyses/new" className={`${styles.actionBtn} ${styles.actionMagenta}`}>
          <span className={styles.actionIcon}>🚀</span>
          <span>Analiz Başlat</span>
        </Link>
      </div>

      <div className={styles.recentSection}>
        <div className={styles.sectionHeader}>
          <h2>Son Analizler</h2>
          <Link href="/analyses" className={styles.viewAll}>Tümünü Gör →</Link>
        </div>

        {loading ? (
          <SkeletonLoader variant="table" />
        ) : recentAnalyses.length > 0 ? (
          <div className={styles.analysesList}>
            {recentAnalyses.map(analysis => (
              <Link href={`/analyses/${analysis.id}`} key={analysis.id} className={styles.analysisRow}>
                <div className={styles.scoreCol}>
                  <ScoreCircle score={analysis.score} size={50} />
                </div>
                <div className={styles.infoCol}>
                  <div className={styles.analysisCv}>{analysis.cvTitle}</div>
                  <div className={styles.analysisJob}>{analysis.jobTitle} - {analysis.jobCompany}</div>
                </div>
                <div className={styles.dateCol}>
                  {formatDate(analysis.createdAt)}
                </div>
                <div className={styles.arrowCol}>→</div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState 
            icon="📊" 
            title="Henüz analiz yok" 
            description="CV ve iş ilanı ekleyerek analiz yapmaya başlayın."
            actionLabel="Analiz Başlat"
            onAction={() => window.location.href = '/analyses/new'}
          />
        )}
      </div>
    </div>
  );
}
