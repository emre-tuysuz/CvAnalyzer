'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiGet, apiGetBlob } from '@/lib/api';
import { AnalysisResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { ScoreCircle } from '@/components/ScoreCircle';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import styles from './analysis-detail.module.css';

export default function AnalysisDetailPage() {
  const [analysis, setAnalysis] = useState<AnalysisResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  
  const params = useParams();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const data = await apiGet<AnalysisResponseDto>(`/analyses/${params.id}`);
        setAnalysis(data);
      } catch (error: any) {
        showToast(error.message || 'Analiz detayı yüklenirken hata oluştu.', 'error');
      } finally {
        setLoading(false);
      }
    };
    if (params.id) fetchAnalysis();
  }, [params.id, showToast]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await apiGetBlob(`/analyses/${params.id}/pdf`);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analiz-raporu-${params.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      showToast('PDF raporu indiriliyor.', 'success');
    } catch (error: any) {
      showToast(error.message || 'PDF indirilirken hata oluştu.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <SkeletonLoader variant="circle" />
        <SkeletonLoader variant="card" count={2} />
      </div>
    );
  }

  if (!analysis) return <div>Analiz bulunamadı.</div>;

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <Link href="/analyses" className={styles.backBtn}>← Geri</Link>
        <button 
          onClick={handleDownloadPdf} 
          disabled={downloading}
          className={`btn-primary ${styles.downloadBtn}`}
        >
          {downloading ? 'İndiriliyor...' : '📥 PDF Rapor İndir'}
        </button>
      </div>

      <div className={styles.heroCard}>
        <div className={styles.scoreSection}>
          <ScoreCircle score={analysis.score} size={160} />
          <h2 className={styles.scoreTitle}>Genel Uyum Skoru</h2>
        </div>
        
        <div className={styles.heroInfo}>
          <div className={styles.infoGroup}>
            <span className={styles.infoLabel}>İncelenen CV</span>
            <div className={styles.infoValue}>{analysis.cvTitle}</div>
          </div>
          <div className={styles.infoDivider}></div>
          <div className={styles.infoGroup}>
            <span className={styles.infoLabel}>Hedeflenen İş İlanı</span>
            <div className={styles.infoValue}>{analysis.jobTitle}</div>
            <div className={styles.infoSubValue}>{analysis.jobCompany}</div>
          </div>
        </div>
      </div>

      <div className={styles.skillsGrid}>
        <div className={styles.skillCard}>
          <h3 className={styles.skillTitle}>
            <span className={styles.iconGreen}>✓</span> Eşleşen Beceriler
          </h3>
          <div className={styles.tagsContainer}>
            {analysis.matchedSkills.length > 0 ? (
              analysis.matchedSkills.map((skill, i) => (
                <span key={i} className={`${styles.tag} ${styles.tagMatch}`}>{skill}</span>
              ))
            ) : (
              <div className={styles.emptyText}>Eşleşen beceri bulunamadı.</div>
            )}
          </div>
        </div>

        <div className={styles.skillCard}>
          <h3 className={styles.skillTitle}>
            <span className={styles.iconRed}>⚠</span> Eksik Beceriler
          </h3>
          <div className={styles.tagsContainer}>
            {analysis.missingSkills.length > 0 ? (
              analysis.missingSkills.map((skill, i) => (
                <span key={i} className={`${styles.tag} ${styles.tagMissing}`}>{skill}</span>
              ))
            ) : (
              <div className={styles.emptyText}>Eksik beceri bulunamadı. Mükemmel eşleşme!</div>
            )}
          </div>
        </div>
      </div>

      <div className={styles.explanationCard}>
        <h3>🤖 AI Değerlendirmesi</h3>
        <p className={styles.explanationText}>{analysis.explanation}</p>
      </div>

      <div className={styles.suggestionsCard}>
        <h3>💡 Gelişim Önerileri</h3>
        <div className={styles.suggestionsList}>
          {analysis.suggestions.length > 0 ? (
            analysis.suggestions.map((suggestion, i) => (
              <div key={i} className={styles.suggestionItem}>
                <div className={styles.suggestionNumber}>{i + 1}</div>
                <div className={styles.suggestionText}>{suggestion}</div>
              </div>
            ))
          ) : (
            <div className={styles.emptyText}>Herhangi bir öneri bulunamadı.</div>
          )}
        </div>
      </div>
    </div>
  );
}
