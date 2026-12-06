export const DELIVERY_STATUS_LABELS = {
  preparing: 'Đang chuẩn bị',
  shipping: 'Đang giao hàng',
  delivered: 'Đã giao thành công',
  returned: 'Hoàn lại',
};

export const DELIVERY_STATUS_COLORS = {
  preparing: '#b9791c',
  shipping: '#2563eb',
  delivered: '#16a34a',
  returned: 'var(--danger)',
};

export const DELIVERY_STATUS_ORDER = ['preparing', 'shipping', 'delivered', 'returned'];

export default DELIVERY_STATUS_LABELS;
