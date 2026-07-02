'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGet } from '@/lib/api';
import { AnalysisResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';
import { ScoreCircle } from '@/components/ScoreCircle';
import styles from './analyses.module.css';

export default function AnalysesPage() {
  const [analyses, setAnalyses] = useState<AnalysisResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { showToast } = useToast();

  useEffect(() => {
    const fetchAnalyses = async () => {
      try {
        const data = await apiGet<AnalysisResponseDto[]>('/analyses');
        setAnalyses(data);
      } catch (error: any) {
        showToast(error.message || 'Analizler yüklenirken hata oluştu.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalyses();
  }, [showToast]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('tr-TR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={`gradient-text ${styles.title}`}>📊 Analizlerim</h1>
        <Link href="/analyses/new" className="btn-primary">
          🚀 Yeni Analiz
        </Link>
      </div>

      {loading ? (
        <div className={styles.grid}>
          <SkeletonLoader variant="card" count={4} />
        </div>
      ) : analyses.length > 0 ? (
        <div className={styles.list}>
          {analyses.map(analysis => (
            <div key={analysis.id} className={styles.card}>
              <div className={styles.scoreWrapper}>
                <ScoreCircle score={analysis.score} size={80} />
              </div>
              <div className={styles.details}>
                <div className={styles.matchInfo}>
                  <div className={styles.cvInfo}>
                    <span className={styles.label}>CV:</span> {analysis.cvTitle}
                  </div>
                  <div className={styles.jobInfo}>
                    <span className={styles.label}>İlan:</span> {analysis.jobTitle} <span className={styles.company}>({analysis.jobCompany})</span>
                  </div>
                </div>
                <div className={styles.date}>{formatDate(analysis.createdAt)}</div>
              </div>
              <div className={styles.actions}>
                <Link href={`/analyses/${analysis.id}`} className={styles.detailBtn}>
                  Detayları Gör →
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState 
          icon="📊" 
          title="Henüz analiz yapılmadı" 
          description="Bir CV ve iş ilanı seçerek yapay zeka destekli uyum analizi başlatın."
          actionLabel="Analiz Başlat"
          onAction={() => window.location.href = '/analyses/new'}
        />
      )}
    </div>
  );
}
