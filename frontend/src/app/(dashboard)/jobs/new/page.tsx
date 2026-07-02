'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiPost } from '@/lib/api';
import { useToast } from '@/components/Toast';
import styles from './new-job.module.css';

export default function NewJobPage() {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await apiPost('/jobs', { title, company, rawText });
      showToast('İş ilanı başarıyla eklendi.', 'success');
      router.push('/jobs');
    } catch (error: any) {
      showToast(error.message || 'İş ilanı eklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Link href="/jobs" className={styles.backBtn}>← Geri</Link>
        <h1 className={styles.title}>Yeni İş İlanı Ekle</h1>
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
              disabled={loading}
            >
              {loading ? 'Ekleniyor...' : 'İlanı Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
