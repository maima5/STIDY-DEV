import { useEffect, useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { INITIAL_FAQS, SUPPORT_INFO } from '@/constants/help-data';
import { fetchFaqs, fetchSupportInfo, submitIssueReport } from '@/services/help';
import { ApiError } from '@/services/api';
import { FaqItem, SupportInfo } from '@/types/help';

export function useHelpCenter() {
  const [faqs, setFaqs] = useState<FaqItem[]>(INITIAL_FAQS);
  const [supportInfo, setSupportInfo] = useState<SupportInfo>(SUPPORT_INFO);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchFaqs(), fetchSupportInfo()])
      .then(([faqData, support]) => {
        if (!mounted) return;
        setFaqs(faqData);
        setSupportInfo(support);
      })
      .catch((err) => console.error('Failed to load help center data:', err));
    return () => {
      mounted = false;
    };
  }, []);
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>('faq_01'); // First item expanded by default as in design screenshot
  const [isContactModalVisible, setIsContactModalVisible] = useState(false);
  const [isReportModalVisible, setIsReportModalVisible] = useState(false);

  // Filter FAQs based on search input
  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [searchQuery, faqs]);

  const toggleFaq = (id: string) => {
    setExpandedFaqId((prev) => (prev === id ? null : id));
  };

  const openContactModal = () => setIsContactModalVisible(true);
  const closeContactModal = () => setIsContactModalVisible(false);

  const openReportModal = () => setIsReportModalVisible(true);
  const closeReportModal = () => setIsReportModalVisible(false);

  const handleCopyEmail = () => {
    Alert.alert(
      'Email Tersalin',
      `Alamat email dukungan (${supportInfo.email}) telah disalin. Silakan kirimkan pertanyaanmu melalui aplikasi email.`,
      [{ text: 'OK', style: 'default' }]
    );
  };

  const handleReportIssue = async (category: string, description: string) => {
    if (!description.trim()) {
      Alert.alert('Perhatian', 'Mohon tuliskan deskripsi kendala teknis yang dialami.');
      return;
    }
    try {
      await submitIssueReport({ category, description });
    } catch (err) {
      Alert.alert('Gagal Mengirim', err instanceof ApiError ? err.message : 'Laporan belum terkirim. Periksa koneksi lalu coba lagi.');
      return;
    }
    closeReportModal();
    Alert.alert(
      'Laporan Terkirim',
      'Terima kasih telah melaporkan kendala. Tim pengembang S-Tidy akan segera memeriksanya.'
    );
  };

  return {
    searchQuery,
    setSearchQuery,
    filteredFaqs,
    expandedFaqId,
    toggleFaq,
    supportInfo,
    isContactModalVisible,
    openContactModal,
    closeContactModal,
    isReportModalVisible,
    openReportModal,
    closeReportModal,
    handleCopyEmail,
    handleReportIssue,
  };
}

