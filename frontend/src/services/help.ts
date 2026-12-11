import { api } from './api';
import { FaqItem, SupportInfo, IssueReportData } from '@/types/help';

// FAQ & info kontak bersifat publik; laporan kendala wajib login.

export async function fetchFaqs(): Promise<FaqItem[]> {
  return (await api<FaqItem[]>('/help/faqs', { noAuth: true })).data;
}

export async function searchFaqs(query: string): Promise<FaqItem[]> {
  const q = query.trim();
  return (await api<FaqItem[]>(`/help/faqs?q=${encodeURIComponent(q)}`, { noAuth: true })).data;
}

export async function fetchSupportInfo(): Promise<SupportInfo> {
  return (await api<SupportInfo>('/help/support', { noAuth: true })).data;
}

export async function submitIssueReport(
  data: IssueReportData
): Promise<{ success: boolean; message: string }> {
  const res = await api('/help/reports', { method: 'POST', body: data });
  return { success: true, message: res.message ?? 'Laporan kendala teknis Anda telah terkirim ke tim pengembang.' };
}
