'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import styles from './register.module.css';
import { useToast } from '@/components/Toast';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { register } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const rules = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password)
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rules.length || !rules.upper || !rules.lower || !rules.number) {
      setError('Lütfen tüm şifre kurallarını sağlayın.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      await register({ fullName, email, password });
      showToast('Kayıt başarılı! Giriş yapabilirsiniz.', 'success');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Kayıt başarısız.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={`gradient-text ${styles.title}`}>CV Analyzer</h1>
          <p className={styles.subtitle}>Yeni Hesap Oluşturun</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="fullName" className={styles.label}>Ad Soyad</label>
            <input
              id="fullName"
              type="text"
              placeholder="Adınız Soyadınız"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="email" className={styles.label}>E-posta</label>
            <input
              id="email"
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="password" className={styles.label}>Şifre</label>
            <div className={styles.passwordWrapper}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={styles.input}
              />
              <button 
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "👁️" : "👁️‍🗨️"}
              </button>
            </div>
            
            <div className={styles.passwordRules}>
              <div className={`${styles.rule} ${rules.length ? styles.valid : ''}`}>
                {rules.length ? '✓' : '○'} Min 8 karakter
              </div>
              <div className={`${styles.rule} ${rules.upper ? styles.valid : ''}`}>
                {rules.upper ? '✓' : '○'} Büyük harf
              </div>
              <div className={`${styles.rule} ${rules.lower ? styles.valid : ''}`}>
                {rules.lower ? '✓' : '○'} Küçük harf
              </div>
              <div className={`${styles.rule} ${rules.number ? styles.valid : ''}`}>
                {rules.number ? '✓' : '○'} Rakam
              </div>
            </div>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button 
            type="submit" 
            className={`btn-primary ${styles.submitBtn}`}
            disabled={isLoading}
          >
            {isLoading ? 'Kayıt olunuyor...' : 'Kayıt Ol'}
          </button>
        </form>

        <div className={styles.footer}>
          Zaten hesabınız var mı? <Link href="/login" className={styles.link}>Giriş Yapın</Link>
        </div>
      </div>
    </div>
  );
}
