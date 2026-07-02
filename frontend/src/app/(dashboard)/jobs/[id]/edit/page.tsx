'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { apiGet, apiPut } from '@/lib/api';
import { JobResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import styles from '@/app/(dashboard)/jobs/new/new-job.module.css';

export default function EditJobPage() {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const job = await apiGet<JobResponseDto>(`/jobs/${params.id}`);
        setTitle(job.title);
        setCompany(job.company);
        setRawText(job.rawText);
      } catch (error: any) {
        showToast(error.message || 'İş ilanı yüklenirken hata oluştu.', 'error');
        router.push('/jobs');
      } finally {
        setLoading(false);
      }
    };
    if (params.id) {
      fetchJob();
    }
  }, [params.id, router, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await apiPut(`/jobs/${params.id}`, { title, company, rawText });
      showToast('İş ilanı başarıyla güncellendi.', 'success');
      router.push('/jobs');
    } catch (error: any) {
      showToast(error.message || 'İş ilanı güncellenirken hata oluştu.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Yükleniyor...</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Link href="/jobs" className={styles.backBtn}>← Geri</Link>
        <h1 className={styles.title}>İş İlanı Düzenle</h1>
      </div>

      <div className={styles.card}>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputRow}>
            <div className={styles.inputGroup}>
              <label htmlFor="title" className={styles.label}>İlan Başlığı</label>
              <input
                id="title"
                type="text"
                placeholder="Ör: Senior Frontend Developer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className={styles.input}
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="company" className={styles.label}>Şirket Adı</label>
              <input
                id="company"
                type="text"
                placeholder="Ör: Tech Company Inc."
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="rawText" className={styles.label}>İlan Detayı</label>
            <textarea
              id="rawText"
              placeholder="İş ilanının gereksinimlerini ve detaylarını buraya yapıştırın..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              required
              className={styles.textarea}
            />
          </div>

          <div className={styles.formActions}>
            <button 
              type="submit" 
              className={`btn-primary ${styles.submitBtn}`}
              disabled={saving}
            >
              {saving ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
