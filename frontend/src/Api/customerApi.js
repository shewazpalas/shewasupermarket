import { API_BASE, getAuthHeaders } from "./apiClient.js";

// 1. Get all customers (ደንበኞችን በሙሉ ማምጣት)
const getCustomers = async (query = "") => {
  const url = query ? `${API_BASE}/customers?${query}` : `${API_BASE}/customers`;
  const res = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

// 2. Get customer by ID (ደንበኛን በ ID ማግኘት)
const getCustomerById = async (id) => {
  const res = await fetch(`${API_BASE}/customers/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

// 3. Create new customer (አዲስ ደንበኛ መመዝገብ)
const createCustomer = async (customerData) => {
  const res = await fetch(`${API_BASE}/customers`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(customerData),
  });
  return await res.json();
};

// 4. Update customer (ደንበኛን ማሻሻል)
const updateCustomer = async (id, customerData) => {
  const res = await fetch(`${API_BASE}/customers/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(customerData),
  });
  return await res.json();
};

// 5. Delete customer (ደንበኛን መሰረዝ)
const deleteCustomer = async (id) => {
  const res = await fetch(`${API_BASE}/customers/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const customerApi = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};

export default customerApi;
