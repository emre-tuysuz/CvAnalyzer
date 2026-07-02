'use client';

import React, { useEffect, useState } from 'react';
import { apiGet } from '@/lib/api';
import { PagedAuditResponse } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';
import styles from './audit.module.css';

export default function AuditPage() {
  const [data, setData] = useState<PagedAuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  
  const { showToast } = useToast();

  useEffect(() => {
    const fetchAudit = async () => {
      setLoading(true);
      try {
        const response = await apiGet<PagedAuditResponse>(`/audit/my?page=${page}&pageSize=${pageSize}`);
        setData(response);
      } catch (error: any) {
        showToast(error.message || 'Denetim kayıtları yüklenirken hata oluştu.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchAudit();
  }, [page, showToast]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('tr-TR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const formatAction = (action: string) => {
    const actionMap: Record<string, string> = {
      'Login': 'Sisteme Giriş',
      'Register': 'Kayıt Olma',
      'CvCreated': 'CV Oluşturuldu',
      'CvUpdated': 'CV Güncellendi',
      'CvDeleted': 'CV Silindi',
      'JobCreated': 'İlan Oluşturuldu',
      'JobUpdated': 'İlan Güncellendi',
      'JobDeleted': 'İlan Silindi',
      'AnalysisCreated': 'Analiz Oluşturuldu',
      'PdfDownloaded': 'PDF İndirildi',
    };
    return actionMap[action] || action;
  };

  const totalPages = data ? Math.ceil(data.totalCount / pageSize) : 0;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={`gradient-text ${styles.title}`}>📋 Denetim Kayıtları</h1>
        <p className={styles.subtitle}>Hesabınızda yapılan işlemlerin geçmişi</p>
      </div>

      <div className={styles.card}>
        {loading ? (
          <SkeletonLoader variant="table" count={5} />
        ) : data && data.items.length > 0 ? (
          <>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Eylem</th>
                    <th>Varlık Tipi</th>
                    <th>Varlık ID</th>
                    <th>Tarih</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <span className={styles.actionBadge}>{formatAction(log.action)}</span>
                      </td>
                      <td>{log.entityType || '-'}</td>
                      <td className={styles.monospace}>
                        {log.entityId ? log.entityId.substring(0, 8) + '...' : '-'}
                      </td>
                      <td>{formatDate(log.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className={styles.pagination}>
                <button 
                  className={styles.pageBtn} 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Önceki
                </button>
                <span className={styles.pageInfo}>
                  Sayfa {page} / {totalPages}
                </span>
                <button 
                  className={styles.pageBtn} 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Sonraki
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState 
            icon="📋" 
            title="Henüz kayıt yok" 
            description="Hesabınızda henüz bir işlem gerçekleştirilmemiş."
          />
        )}
      </div>
    </div>
  );
}
