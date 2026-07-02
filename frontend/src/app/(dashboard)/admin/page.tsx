'use client';

import React, { useEffect, useState } from 'react';
import { apiGet, apiPut, apiDelete } from '@/lib/api';
import { AdminUserDto } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import styles from './admin.module.css';

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null,
  });

  const { showToast } = useToast();

  const fetchUsers = async () => {
    try {
      const data = await apiGet<AdminUserDto[]>('/admin/users');
      setUsers(data);
    } catch (error: any) {
      showToast(error.message || 'Kullanıcılar yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleToggle = async (userId: string, currentRoles: string[]) => {
    try {
      const newRoles = currentRoles.includes('Admin') 
        ? currentRoles.filter(r => r !== 'Admin') 
        : [...currentRoles, 'Admin'];
        
      await apiPut(`/admin/users/${userId}/roles`, newRoles);
      showToast('Rol güncellendi.', 'success');
      fetchUsers();
    } catch (error: any) {
      showToast(error.message || 'Rol güncellenirken hata oluştu.', 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteModal.id) return;
    
    try {
      await apiDelete(`/admin/users/${deleteModal.id}`);
      showToast('Kullanıcı başarıyla silindi.', 'success');
      setDeleteModal({ isOpen: false, id: null });
      fetchUsers();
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
        <h1 className={`gradient-text ${styles.title}`}>👥 Kullanıcı Yönetimi</h1>
        <p className={styles.subtitle}>Sistemdeki kullanıcıları ve yetkilerini yönetin</p>
      </div>

      <div className={styles.card}>
        {loading ? (
          <SkeletonLoader variant="table" count={5} />
        ) : users.length > 0 ? (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>E-posta</th>
                  <th>Kayıt Tarihi</th>
                  <th>Roller</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className={styles.userInfo}>
                        <div className={styles.avatar}>
                          {user.fullName.charAt(0).toUpperCase()}
                        </div>
                        <span className={styles.userName}>{user.fullName}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td>
                      <div className={styles.roles}>
                        {user.roles.map(role => (
                          <span key={role} className={`${styles.roleBadge} ${role === 'Admin' ? styles.roleAdmin : styles.roleUser}`}>
                            {role}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button 
                          className={styles.actionBtn}
                          onClick={() => handleRoleToggle(user.id, user.roles)}
                          title={user.roles.includes('Admin') ? 'Admin Yetkisini Al' : 'Admin Yap'}
                        >
                          {user.roles.includes('Admin') ? '⬇️ Yetki Al' : '⬆️ Yetki Ver'}
                        </button>
                        <button 
                          className={`${styles.actionBtn} ${styles.deleteBtn}`}
                          onClick={() => setDeleteModal({ isOpen: true, id: user.id })}
                        >
                          🗑️ Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState 
            icon="👥" 
            title="Kullanıcı bulunamadı" 
            description="Sistemde henüz kullanıcı yok."
          />
        )}
      </div>

      <Modal 
        isOpen={deleteModal.isOpen} 
        onClose={() => setDeleteModal({ isOpen: false, id: null })}
        title="Kullanıcıyı Sil"
      >
        <div className={styles.modalContent}>
          <p>Bu kullanıcıyı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.</p>
          <div className={styles.modalActions}>
            <button className="btn-secondary" onClick={() => setDeleteModal({ isOpen: false, id: null })}>
              İptal
            </button>
            <button className="btn-danger" onClick={handleDeleteUser}>
              Evet, Sil
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
