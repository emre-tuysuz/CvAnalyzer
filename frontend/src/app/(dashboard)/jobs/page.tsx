'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGet, apiDelete } from '@/lib/api';
import { JobResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import styles from './jobs.module.css';

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null,
  });
  
  const { showToast } = useToast();

  const fetchJobs = async () => {
    try {
      const data = await apiGet<JobResponseDto[]>('/jobs');
      setJobs(data);
    } catch (error: any) {
      showToast(error.message || 'İş ilanları yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleDelete = async () => {
    if (!deleteModal.id) return;
    
    try {
      await apiDelete(`/jobs/${deleteModal.id}`);
      showToast('İş ilanı başarıyla silindi.', 'success');
      setDeleteModal({ isOpen: false, id: null });
      fetchJobs();
    } catch (error: any) {
      showToast(error.message || 'Silme işlemi başarısız oldu.', 'error');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('tr-TR', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={`gradient-text ${styles.title}`}>💼 İş İlanları</h1>
        <Link href="/jobs/new" className="btn-primary">
          ➕ Yeni İlan Ekle
        </Link>
      </div>

      {loading ? (
        <div className={styles.grid}>
          <SkeletonLoader variant="card" count={4} />
        </div>
      ) : jobs.length > 0 ? (
        <div className={styles.grid}>
          {jobs.map(job => (
            <div key={job.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.headerLeft}>
                  <h3 className={styles.jobTitle}>{job.title}</h3>
                  <div className={styles.companyBadge}>
                    🏢 {job.company}
                  </div>
                </div>
                <span className={styles.date}>{formatDate(job.createdAt)}</span>
              </div>
              <div className={styles.preview}>
                {job.rawText.substring(0, 150)}
                {job.rawText.length > 150 ? '...' : ''}
              </div>
              <div className={styles.actions}>
                <Link href={`/jobs/${job.id}/edit`} className={styles.editBtn}>
                  ✏️ Düzenle
                </Link>
                <button 
                  onClick={() => setDeleteModal({ isOpen: true, id: job.id })}
                  className={styles.deleteBtn}
                >
                  🗑️ Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState 
          icon="💼" 
          title="Henüz iş ilanı eklemediniz" 
          description="Hedeflediğiniz iş ilanlarını ekleyerek CV'nizle ne kadar uyumlu olduğunuzu görün."
          actionLabel="İlan Ekle"
          onAction={() => window.location.href = '/jobs/new'}
        />
      )}

      <Modal 
        isOpen={deleteModal.isOpen} 
        onClose={() => setDeleteModal({ isOpen: false, id: null })}
        title="İş İlanını Sil"
      >
        <div className={styles.modalContent}>
          <p>Bu iş ilanını silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve bu ilana ait tüm analizler de silinecektir.</p>
          <div className={styles.modalActions}>
            <button className="btn-secondary" onClick={() => setDeleteModal({ isOpen: false, id: null })}>
              İptal
            </button>
            <button className="btn-danger" onClick={handleDelete}>
              Evet, Sil
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
