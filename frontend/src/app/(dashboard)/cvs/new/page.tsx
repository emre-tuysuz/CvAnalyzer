'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiPost, apiPostFormData } from '@/lib/api';
import { useToast } from '@/components/Toast';
import styles from './new-cv.module.css';

export default function NewCvPage() {
  const [tab, setTab] = useState<'text' | 'file'>('text');
  const [title, setTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { showToast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      
      if (!validTypes.includes(selectedFile.type)) {
        showToast('Sadece PDF ve DOCX dosyaları desteklenmektedir.', 'error');
        return;
      }
      
      if (selectedFile.size > 5 * 1024 * 1024) {
        showToast('Dosya boyutu 5MB\'dan küçük olmalıdır.', 'error');
        return;
      }
      
      setFile(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      // Create a synthetic event object and reuse handleFileChange logic
      const synthEvent = {
        target: { files: e.dataTransfer.files }
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      handleFileChange(synthEvent);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (tab === 'text') {
        await apiPost('/cvs', { title, rawText });
      } else {
        if (!file) {
          showToast('Lütfen bir dosya seçin.', 'error');
          setLoading(false);
          return;
        }
        const formData = new FormData();
        formData.append('File', file);
        formData.append('Title', title);
        await apiPostFormData('/cvs/upload', formData);
      }
      
      showToast('CV başarıyla oluşturuldu.', 'success');
      router.push('/cvs');
    } catch (error: any) {
      showToast(error.message || 'CV oluşturulurken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Link href="/cvs" className={styles.backBtn}>← Geri</Link>
        <h1 className={styles.title}>Yeni CV Ekle</h1>
      </div>

      <div className={styles.tabs}>
        <button 
          className={`${styles.tabBtn} ${tab === 'text' ? styles.activeTab : ''}`}
          onClick={() => setTab('text')}
        >
          📝 Metin Girişi
        </button>
        <button 
          className={`${styles.tabBtn} ${tab === 'file' ? styles.activeTab : ''}`}
          onClick={() => setTab('file')}
        >
          📎 Dosya Yükleme
        </button>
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

          {tab === 'text' ? (
            <div className={styles.inputGroup}>
              <label htmlFor="rawText" className={styles.label}>CV İçeriği</label>
              <textarea
                id="rawText"
                placeholder="CV içeriğinizi buraya yapıştırın..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                required={tab === 'text'}
                className={styles.textarea}
              />
            </div>
          ) : (
            <div className={styles.inputGroup}>
              <label className={styles.label}>Dosya Yükle (PDF / DOCX)</label>
              <div 
                className={styles.dropzone}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className={styles.hiddenInput} 
                  accept=".pdf,.docx"
                  onChange={handleFileChange}
                />
                
                {file ? (
                  <div className={styles.fileInfo}>
                    <div className={styles.fileIcon}>📄</div>
                    <div className={styles.fileName}>{file.name}</div>
                    <div className={styles.fileSize}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                    <button 
                      type="button" 
                      className={styles.removeFileBtn}
                      onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    >
                      Kaldır
                    </button>
                  </div>
                ) : (
                  <div className={styles.dropContent}>
                    <div className={styles.dropIcon}>☁️</div>
                    <div>Dosyayı sürükleyip bırakın</div>
                    <div className={styles.dropOr}>veya</div>
                    <div className={styles.browseText}>Bilgisayardan Seçin</div>
                    <div className={styles.limitsText}>Max 5MB (PDF veya DOCX)</div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className={styles.formActions}>
            <button 
              type="submit" 
              className={`btn-primary ${styles.submitBtn}`}
              disabled={loading || (tab === 'file' && !file)}
            >
              {loading ? 'Oluşturuluyor...' : 'CV Oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
