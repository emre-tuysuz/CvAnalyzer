'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGet, apiDelete } from '@/lib/api';
import { CvResponseDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import styles from './cvs.module.css';

export default function CvsPage() {
  const [cvs, setCvs] = useState<CvResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null,
  });
  
  const { showToast } = useToast();

  const fetchCvs = async () => {
    try {
      const data = await apiGet<CvResponseDto[]>('/cvs');
      setCvs(data);
    } catch (error: any) {
      showToast(error.message || 'CV\'ler yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCvs();
  }, []);

  const handleDelete = async () => {
    if (!deleteModal.id) return;
    
    try {
      await apiDelete(`/cvs/${deleteModal.id}`);
      showToast('CV başarıyla silindi.', 'success');
      setDeleteModal({ isOpen: false, id: null });
      fetchCvs();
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
        <h1 className={`gradient-text ${styles.title}`}>📄 CV'lerim</h1>
        <Link href="/cvs/new" className="btn-primary">
          ➕ Yeni CV Ekle
        </Link>
      </div>

      {loading ? (
        <div className={styles.grid}>
          <SkeletonLoader variant="card" count={4} />
        </div>
      ) : cvs.length > 0 ? (
        <div className={styles.grid}>
          {cvs.map(cv => (
            <div key={cv.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cvTitle}>{cv.title}</h3>
                <span className={styles.date}>{formatDate(cv.createdAt)}</span>
              </div>
              <div className={styles.preview}>
                {cv.rawText.substring(0, 150)}
                {cv.rawText.length > 150 ? '...' : ''}
              </div>
              <div className={styles.actions}>
                <Link href={`/cvs/${cv.id}/edit`} className={styles.editBtn}>
                  ✏️ Düzenle
                </Link>
                <button 
                  onClick={() => setDeleteModal({ isOpen: true, id: cv.id })}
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
          icon="📄" 
          title="Henüz CV eklemediniz" 
          description="CV ekleyerek iş ilanlarıyla olan uyumunuzu analiz etmeye başlayın."
          actionLabel="CV Ekle"
          onAction={() => window.location.href = '/cvs/new'}
        />
      )}

      <Modal 
        isOpen={deleteModal.isOpen} 
        onClose={() => setDeleteModal({ isOpen: false, id: null })}
        title="CV'yi Sil"
      >
        <div className={styles.modalContent}>
          <p>Bu CV'yi silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve bu CV'ye ait tüm analizler de silinecektir.</p>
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
