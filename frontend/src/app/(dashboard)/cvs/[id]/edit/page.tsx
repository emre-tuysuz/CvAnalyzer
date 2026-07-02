'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { apiGet, apiPut } from '@/lib/api';
import { CvResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import styles from '@/app/(dashboard)/cvs/new/new-cv.module.css';

export default function EditCvPage() {
  const [title, setTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchCv = async () => {
      try {
        const cv = await apiGet<CvResponseDto>(`/cvs/${params.id}`);
        setTitle(cv.title);
        setRawText(cv.rawText);
      } catch (error: any) {
        showToast(error.message || 'CV yüklenirken hata oluştu.', 'error');
        router.push('/cvs');
      } finally {
        setLoading(false);
      }
    };
    if (params.id) {
      fetchCv();
    }
  }, [params.id, router, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await apiPut(`/cvs/${params.id}`, { title, rawText });
      showToast('CV başarıyla güncellendi.', 'success');
      router.push('/cvs');
    } catch (error: any) {
      showToast(error.message || 'CV güncellenirken hata oluştu.', 'error');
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
        <Link href="/cvs" className={styles.backBtn}>← Geri</Link>
        <h1 className={styles.title}>CV Düzenle</h1>
      </div>

      <div className={styles.card}>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="title" className={styles.label}>CV Başlığı</label>
            <input
              id="title"
              type="text"
              placeholder="Ör: Yazılım Geliştirici CV"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="rawText" className={styles.label}>CV İçeriği</label>
            <textarea
              id="rawText"
              placeholder="CV içeriğinizi buraya yapıştırın..."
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
