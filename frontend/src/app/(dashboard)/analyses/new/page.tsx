'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiGet, apiPost } from '@/lib/api';
import { CvResponseDto, JobResponseDto, AnalysisResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import styles from './new-analysis.module.css';

export default function NewAnalysisPage() {
  const [cvs, setCvs] = useState<CvResponseDto[]>([]);
  const [jobs, setJobs] = useState<JobResponseDto[]>([]);
  const [selectedCv, setSelectedCv] = useState<string>('');
  const [selectedJob, setSelectedJob] = useState<string>('');
  
  const [initialLoading, setInitialLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cvsData, jobsData] = await Promise.all([
          apiGet<CvResponseDto[]>('/cvs'),
          apiGet<JobResponseDto[]>('/jobs')
        ]);
        setCvs(cvsData);
        setJobs(jobsData);
      } catch (error: any) {
        showToast(error.message || 'Veriler yüklenirken hata oluştu.', 'error');
      } finally {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, [showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCv || !selectedJob) {
      showToast('Lütfen bir CV ve bir iş ilanı seçin.', 'error');
      return;
    }
    
    setAnalyzing(true);

    try {
      const response = await apiPost<AnalysisResponseDto>('/analyses', {
        cvId: selectedCv,
        jobId: selectedJob
      });
      showToast('Analiz başarıyla tamamlandı!', 'success');
      router.push(`/analyses/${response.id}`);
    } catch (error: any) {
      showToast(error.message || 'Analiz sırasında bir hata oluştu.', 'error');
      setAnalyzing(false);
    }
  };

  const selectedCvData = cvs.find(c => c.id === selectedCv);
  const selectedJobData = jobs.find(j => j.id === selectedJob);

  if (initialLoading) {
    return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Yükleniyor...</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Link href="/analyses" className={styles.backBtn}>← Geri</Link>
        <h1 className={styles.title}>🚀 Yeni Analiz Başlat</h1>
      </div>

      <div className={styles.card}>
        {cvs.length === 0 || jobs.length === 0 ? (
          <div className={styles.warningBox}>
            <h3>Analiz yapabilmek için eksik verileriniz var:</h3>
            <ul>
              {cvs.length === 0 && <li>Önce bir <Link href="/cvs/new">CV eklemelisiniz</Link>.</li>}
              {jobs.length === 0 && <li>Önce bir <Link href="/jobs/new">İş İlanı eklemelisiniz</Link>.</li>}
            </ul>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.step}>
              <div className={styles.stepNumber}>1</div>
              <div className={styles.stepContent}>
                <label htmlFor="cvSelect" className={styles.label}>Hangi CV'nizi analiz etmek istiyorsunuz?</label>
                <select
                  id="cvSelect"
                  value={selectedCv}
                  onChange={(e) => setSelectedCv(e.target.value)}
                  className={styles.select}
                  required
                  disabled={analyzing}
                >
                  <option value="">-- CV Seçin --</option>
                  {cvs.map(cv => (
                    <option key={cv.id} value={cv.id}>{cv.title}</option>
                  ))}
                </select>
                
                {selectedCvData && (
                  <div className={styles.previewCard}>
                    <strong>Seçilen CV:</strong> {selectedCvData.title}
                  </div>
                )}
              </div>
            </div>

            <div className={styles.step}>
              <div className={styles.stepNumber}>2</div>
              <div className={styles.stepContent}>
                <label htmlFor="jobSelect" className={styles.label}>Hangi iş ilanına başvuru yapacaksınız?</label>
                <select
                  id="jobSelect"
                  value={selectedJob}
                  onChange={(e) => setSelectedJob(e.target.value)}
                  className={styles.select}
                  required
                  disabled={analyzing}
                >
                  <option value="">-- İş İlanı Seçin --</option>
                  {jobs.map(job => (
                    <option key={job.id} value={job.id}>{job.title} ({job.company})</option>
                  ))}
                </select>

                {selectedJobData && (
                  <div className={styles.previewCard}>
                    <strong>Seçilen İlan:</strong> {selectedJobData.title} <br/>
                    <small style={{ color: 'var(--text-muted)' }}>{selectedJobData.company}</small>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.formActions}>
              <button 
                type="submit" 
                className={`btn-primary ${styles.submitBtn}`}
                disabled={analyzing || !selectedCv || !selectedJob}
              >
                {analyzing ? (
                  <span className={styles.analyzingText}>
                    <span className={styles.spinner}></span>
                    AI Analiz Yapıyor... Bu işlem 10-15 saniye sürebilir.
                  </span>
                ) : (
                  'Analizi Başlat'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
