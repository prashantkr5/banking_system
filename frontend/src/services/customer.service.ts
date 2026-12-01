import { apiClient } from './api';
import type { ApiResponse, CreateCustomerPayload, Customer } from '../types/api.types';

export const customerService = {
  async createProfile(payload: CreateCustomerPayload): Promise<Customer> {
    const res = await apiClient.post<ApiResponse<{ customer: Customer }>>('/v1/customers', payload);
    if (!res.data.data?.customer) throw new Error('Failed to create customer profile');
    return res.data.data.customer;
  },

  async getMyProfile(): Promise<Customer> {
    const res = await apiClient.get<ApiResponse<{ customer: Customer }>>('/v1/customers/me');
    if (!res.data.data?.customer) throw new Error('Customer profile not found');
    return res.data.data.customer;
  },

  async updateProfile(id: string, payload: Partial<CreateCustomerPayload>): Promise<Customer> {
    const res = await apiClient.put<ApiResponse<{ customer: Customer }>>(`/v1/customers/${id}`, payload);
    if (!res.data.data?.customer) throw new Error('Failed to update customer profile');
    return res.data.data.customer;
  },
};
