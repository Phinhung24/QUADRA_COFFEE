import { useState, useEffect, useMemo } from 'react';
import {
  Search, XCircle, ArrowRightLeft, Trash2, ReceiptText, Filter, CreditCard, Banknote, QrCode,
  Truck, PackageCheck,
} from 'lucide-react';
import { orderApi, settingsApi, tableApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, searchList } from '../utils/text';
import Modal from '../components/Modal';
import PrintBill, { PAYMENT_LABELS, TYPE_LABELS, STATUS_LABELS } from '../components/PrintBill';
import EmptyState from '../components/EmptyState';
import { DELIVERY_STATUS_LABELS, DELIVERY_STATUS_COLORS } from '../constants/delivery';

const PAYMENT_METHODS = [
  { key: 'cash', label: 'Tiền mặt', icon: Banknote },
  { key: 'transfer', label: 'Chuyển khoản', icon: CreditCard },
  { key: 'vietqr', label: 'VietQR', icon: QrCode },
];

export default function OrdersPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [orders, setOrders] = useState([]);
  const [shop, setShop] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [selected, setSelected] = useState([]);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState(null);
  const [tables, setTables] = useState([]);

  const [payOrderTarget, setPayOrderTarget] = useState(null);
  const [payMethod, setPayMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');

  const [shipTarget, setShipTarget] = useState(null);
  const [shipPartner, setShipPartner] = useState('');
  const [shipNote, setShipNote] = useState('');
  const [shipLoading, setShipLoading] = useState(false);

  const load = async () => {
    try {
      const res = await orderApi.list({});
      setOrders(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    settingsApi
      .get()
      .then((res) => setShop(res.data))
      .catch(() => {});
    tableApi
      .list({})
      .then((res) => setTables(res.data || []))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    let list = orders.filter((o) => (status === 'all' || o.status === status) && (type === 'all' || o.type === type));
    return searchList(list, keyword, ['orderNo', 'tableName', 'customer']);
  }, [orders, status, type, keyword]);

  const toggleSelect = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handlePayOrder = async () => {
    if (!payOrderTarget) return;
    try {
      await orderApi.pay(payOrderTarget._id, {
        paymentMethod: payMethod,
        amountPaid: Number(amountPaid) || payOrderTarget.total,
      });
      toast.success(`Đã thanh toán đơn ${payOrderTarget.orderNo}`);
      setPayOrderTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Chốt bill & đi giao hàng cho đơn giao hàng đã thu tiền
  const handleShip = async (deliveryStatus = 'shipping') => {
    if (!shipTarget) return;
    setShipLoading(true);
    try {
      const res = await orderApi.ship(shipTarget._id, {
        shippingPartner: shipPartner.trim(),
        shippingNote: shipNote.trim(),
        deliveryStatus,
      });
      toast.success(res.message || 'Đã chốt bill và đi giao hàng');
      setShipTarget(null);
      setShipPartner('');
      setShipNote('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setShipLoading(false);
    }
  };

  const handleCancel = async (order) => {
    if (!window.confirm(`Huỷ đơn ${order.orderNo}?`)) return;
    try {
      await orderApi.cancel(order._id);
      toast.success('Đã huỷ đơn');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (order) => {
    if (!window.confirm(`Xoá vĩnh viễn đơn ${order.orderNo}?`)) return;
    try {
      await orderApi.remove(order._id);
      toast.success('Đã xoá đơn');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMerge = async () => {
    if (selected.length < 2) return toast.error('Chọn ít nhất 2 đơn để gộp');
    try {
      const res = await orderApi.merge({ orderIds: selected });
      toast.success(res.message);
      setMergeOpen(false);
      setSelected([]);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMove = async () => {
    if (!moveTarget) return toast.error('Chọn bàn muốn chuyển tới');
    try {
      const res = await orderApi.move(moveTarget._id, moveTarget.tableId);
      toast.success(res.message);
      setMoveOpen(false);
      setMoveTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm đơn theo mã, bàn, tên khách..."
          />
        </div>
        <div className="chip-row">
          {[
            { k: 'all', label: 'Tất cả' },
            { k: 'pending', label: 'Chờ thanh toán' },
            { k: 'paid', label: 'Đã thanh toán' },
            { k: 'cancelled', label: 'Đã huỷ' },
          ].map((s) => (
            <button key={s.k} className={`chip ${status === s.k ? 'active' : ''}`} onClick={() => setStatus(s.k)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="chip-row">
          {[
            { k: 'all', label: 'Mọi loại' },
            { k: 'dine-in', label: 'Ăn tại bàn' },
            { k: 'takeaway', label: 'Mang đi' },
            { k: 'delivery', label: 'Giao hàng' },
          ].map((s) => (
            <button key={s.k} className={`chip ${type === s.k ? 'active' : ''}`} onClick={() => setType(s.k)}>
              {s.label}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {selected.length >= 2 && (
          <button className="btn btn-sky" onClick={() => setMergeOpen(true)}>
            <Filter size={15} /> Gộp {selected.length} hoá đơn
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không có đơn hàng" message="Chưa có đơn nào khớp bộ lọc" icon={<ReceiptText size={26} />} />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" readOnly />
                  </th>
                  <th>Mã đơn</th>
                  <th>Thời gian</th>
                  <th>Loại</th>
                  <th>Bàn</th>
                  <th>Món</th>
                  <th>Thu ngân</th>
                  <th>Thanh toán</th>
                  <th>Tổng</th>
                  <th>Trạng thái</th>
                  <th>Giao hàng</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o._id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.includes(o._id)}
                        onChange={() => toggleSelect(o._id)}
                      />
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 12.5 }}>{o.orderNo}</td>
                    <td style={{ fontSize: 12.5, color: 'var(--ink-500)' }}>{formatDate(o.createdAt)}</td>
                    <td>
                      <span className="badge badge-muted">{TYPE_LABELS[o.type]}</span>
                    </td>
                    <td>{o.tableName || <span style={{ color: 'var(--ink-300)' }}>—</span>}</td>
                    <td style={{ fontSize: 12.5, maxWidth: 190 }}>
                      {o.items?.slice(0, 2).map((i) => i.name).join(', ')}
                      {o.items?.length > 2 && ` +${o.items.length - 2}`}
                    </td>
                    <td style={{ fontSize: 12.5 }}>{o.staffName}</td>
                    <td>
                      <span className="badge badge-sky">{PAYMENT_LABELS[o.paymentMethod] || '—'}</span>
                    </td>
                    <td style={{ fontWeight: 800, color: 'var(--pink-600)' }}>{formatCurrency(o.total)}</td>
                    <td>
                      <span
                        className={`badge ${
                          o.status === 'paid' ? 'badge-mint' : o.status === 'cancelled' ? 'badge-danger' : 'badge-warning'
                        }`}
                      >
                        {STATUS_LABELS[o.status]}
                      </span>
                    </td>
                    <td>
                      {o.type === 'delivery' || o.type === 'takeaway' ? (
                        o.deliveryStatus ? (
                          <span
                            className="badge"
                            style={{
                              background: 'var(--ink-100, #f4f1f5)',
                              color: DELIVERY_STATUS_COLORS[o.deliveryStatus] || 'var(--ink-500)',
                            }}
                          >
                            {DELIVERY_STATUS_LABELS[o.deliveryStatus] || o.deliveryStatus}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--ink-300)', fontSize: 12.5 }}>—</span>
                        )
                      ) : (
                        <span style={{ color: 'var(--ink-300)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {o.status === 'pending' && (
                          <button
                            className="btn btn-sm"
                            title="Thanh toán"
                            onClick={() => {
                              setPayOrderTarget(o);
                              setPayMethod('cash');
                              setAmountPaid(String(o.total));
                            }}
                          >
                            <CreditCard size={13} /> Thu tiền
                          </button>
                        )}
                        {(o.type === 'delivery' || o.type === 'takeaway') && o.status === 'paid' && o.deliveryStatus !== 'shipping' && o.deliveryStatus !== 'delivered' && (
                          <button
                            className="btn btn-mint btn-sm"
                            title={o.type === 'delivery' ? 'Chốt bill & đi giao hàng' : 'Chốt bill & sẵn sàng'}
                            onClick={() => {
                              setShipTarget(o);
                              setShipPartner(o.shippingPartner || '');
                              setShipNote(o.shippingNote || '');
                            }}
                          >
                            {o.type === 'delivery' ? (
                              <>
                                <Truck size={13} /> Chốt &amp; đi ship
                              </>
                            ) : (
                              <>
                                <PackageCheck size={13} /> Chốt &amp; sẵn sàng
                              </>
                            )}
                          </button>
                        )}
                        {(o.type === 'delivery' || o.type === 'takeaway') && o.deliveryStatus === 'shipping' && (
                          <button
                            className="btn btn-sky btn-sm"
                            title="Đánh dấu đã giao thành công"
                            onClick={() => {
                              setShipTarget(o);
                              setShipPartner(o.shippingPartner || '');
                              setShipNote(o.shippingNote || '');
                            }}
                          >
                            <PackageCheck size={13} /> Đã giao
                          </button>
                        )}
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          title="Chi tiết"
                          onClick={() => setDetail(o)}
                        >
                          <ReceiptText size={14} />
                        </button>
                        {o.status === 'paid' && <PrintBill order={o} shop={shop} />}
                        {o.status !== 'cancelled' && (
                          <button
                            className="btn btn-ghost btn-sm btn-icon"
                            title="Chuyển bàn"
                            onClick={() => {
                              setMoveTarget({ ...o, tableId: '' });
                              setMoveOpen(true);
                            }}
                          >
                            <ArrowRightLeft size={14} />
                          </button>
                        )}
                        {o.status !== 'cancelled' && (
                          <button className="btn btn-ghost btn-sm btn-icon" title="Huỷ đơn" onClick={() => handleCancel(o)}>
                            <XCircle size={14} />
                          </button>
                        )}
                        {isAdmin && (
                          <button className="btn btn-danger btn-sm btn-icon" title="Xoá đơn" onClick={() => handleDelete(o)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {}
      <Modal
        open={Boolean(payOrderTarget)}
        title={`Thanh toán đơn ${payOrderTarget?.orderNo || ''}`}
        onClose={() => setPayOrderTarget(null)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setPayOrderTarget(null)}>
              Huỷ
            </button>
            <button className="btn" onClick={handlePayOrder}>
              Xác nhận thanh toán
            </button>
          </>
        }
      >
        {payOrderTarget && (
          <>
            <div className="pay-summary">
              <div><span>Bàn</span><span>{payOrderTarget.tableName || 'Mang đi'}</span></div>
              <div className="pay-total"><span>CẦN THU</span><span>{formatCurrency(payOrderTarget.total)}</span></div>
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label>Phương thức thanh toán</label>
              <div className="chip-row">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.key}
                      className={`chip ${payMethod === pm.key ? 'active' : ''}`}
                      onClick={() => setPayMethod(pm.key)}
                    >
                      <Icon size={14} /> {pm.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {payMethod === 'cash' && (
              <div className="field" style={{ marginTop: 14 }}>
                <label>Tiền khách trả</label>
                <input
                  className="input"
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(String(e.target.value).replace(/[^0-9]/g, ''))}
                />
              </div>
            )}
          </>
        )}
      </Modal>

      {}
      <Modal
        open={Boolean(shipTarget)}
        title={shipTarget?.deliveryStatus === 'shipping' ? `Xác nhận đã giao` : `Chốt bill & đi giao hàng`}
        onClose={() => setShipTarget(null)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShipTarget(null)}>
              Huỷ
            </button>
            {shipTarget?.deliveryStatus === 'shipping' ? (
              <button className="btn btn-mint" disabled={shipLoading} onClick={() => handleShip('delivered')}>
                <PackageCheck size={15} /> Đã giao thành công
              </button>
            ) : shipTarget?.type === 'takeaway' ? (
              <button className="btn btn-mint" disabled={shipLoading} onClick={() => handleShip('shipping')}>
                <PackageCheck size={15} /> Chốt bill &amp; Sẵn sàng
              </button>
            ) : (
              <button className="btn btn-mint" disabled={shipLoading} onClick={() => handleShip('shipping')}>
                <Truck size={15} /> Chốt bill &amp; Đi giao hàng
              </button>
            )}
          </>
        }
      >
        {shipTarget && (
          <>
            <div className="pay-summary">
              <div><span>Mã đơn</span><span><b>{shipTarget.orderNo}</b></span></div>
              <div><span>Loại</span><span>{TYPE_LABELS[shipTarget.type]}</span></div>
              {shipTarget.type === 'delivery' && (
                <>
                  <div><span>Khách</span><span>{shipTarget.customer?.name || '—'}</span></div>
                  <div><span>SĐT</span><span>{shipTarget.customer?.phone || '—'}</span></div>
                  <div><span>Địa chỉ</span><span>{shipTarget.customer?.address || '—'}</span></div>
                </>
              )}
              <div className="pay-total"><span>TỔNG</span><span>{formatCurrency(shipTarget.total)}</span></div>
            </div>
            {shipTarget.type === 'delivery' && (
              <>
                <div className="field" style={{ marginTop: 14 }}>
                  <label>Đơn vị vận chuyển (tuỳ chọn)</label>
                  <input
                    className="input"
                    value={shipPartner}
                    onChange={(e) => setShipPartner(e.target.value)}
                    placeholder="VD: Grab, Shipper, Giao nhanh..."
                  />
                </div>
                <div className="field" style={{ marginTop: 12 }}>
                  <label>Ghi chú giao hàng (tuỳ chọn)</label>
                  <input
                    className="input"
                    value={shipNote}
                    onChange={(e) => setShipNote(e.target.value)}
                    placeholder="VD: Gọi trước, giao sau 17h..."
                  />
                </div>
              </>
            )}
          </>
        )}
      </Modal>

      {}
      <Modal open={Boolean(detail)} title={`Đơn ${detail?.orderNo || ''}`} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <div className="pay-summary">
              <div><span>Loại</span><span>{TYPE_LABELS[detail.type]}</span></div>
              <div><span>Bàn</span><span>{detail.tableName || '—'}</span></div>
              {detail.type === 'delivery' && (
                <>
                  <div><span>Khách</span><span>{detail.customer?.name || '—'}</span></div>
                  <div><span>SĐT</span><span>{detail.customer?.phone || '—'}</span></div>
                  <div><span>Địa chỉ</span><span>{detail.customer?.address || '—'}</span></div>
                  <div>
                    <span>Giao hàng</span>
                    <span>
                      <b style={{ color: DELIVERY_STATUS_COLORS[detail.deliveryStatus] || 'var(--ink-500)' }}>
                        {DELIVERY_STATUS_LABELS[detail.deliveryStatus] || 'Chưa đi giao'}
                      </b>
                    </span>
                  </div>
                  {detail.shippingPartner && (
                    <div><span>Đơn vị vận chuyển</span><span>{detail.shippingPartner}</span></div>
                  )}
                  {detail.shippingNote && (
                    <div><span>Ghi chú giao hàng</span><span>{detail.shippingNote}</span></div>
                  )}
                </>
              )}
              <div><span>Thu ngân</span><span>{detail.staffName}</span></div>
              <div><span>Thanh toán</span><span>{PAYMENT_LABELS[detail.paymentMethod]}</span></div>
              <div className="pay-total"><span>TỔNG</span><span>{formatCurrency(detail.total)}</span></div>
            </div>
            <div className="bill-items">
              {detail.items.map((it, idx) => (
                <div key={idx} className="bill-row">
                  <span>
                    {it.quantity}× {it.name}
                    {it.size ? ` (${it.size})` : ''}
                    {it.toppings?.length ? ` + ${it.toppings.map((t) => t.name).join(', ')}` : ''}
                  </span>
                  <b>{formatCurrency(it.total)}</b>
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>

      {}
      <Modal
        open={mergeOpen}
        title="Gộp hoá đơn"
        onClose={() => setMergeOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setMergeOpen(false)}>
              Huỷ
            </button>
            <button className="btn btn-sky" onClick={handleMerge}>
              Gộp {selected.length} đơn
            </button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-500)', marginBottom: 12 }}>
          Toàn bộ món của các đơn đã chọn sẽ được gộp vào một hoá đơn. Các đơn còn lại được huỷ.
        </p>
        {orders
          .filter((o) => selected.includes(o._id))
          .map((o) => (
            <div key={o._id} className="bill-row">
              <span>{o.orderNo} • {o.tableName || TYPE_LABELS[o.type]}</span>
              <b>{formatCurrency(o.total)}</b>
            </div>
          ))}
      </Modal>

      {}
      <Modal
        open={moveOpen}
        title={`Chuyển bàn cho đơn ${moveTarget?.orderNo || ''}`}
        onClose={() => setMoveOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setMoveOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleMove}>
              Chuyển bàn
            </button>
          </>
        }
      >
        <div className="field">
          <label>Bàn mới</label>
          <select
            className="select"
            value={moveTarget?.tableId || ''}
            onChange={(e) => setMoveTarget((t) => ({ ...t, tableId: e.target.value }))}
          >
            <option value="">-- Chọn bàn --</option>
            {tables
              .filter((t) => t.status === 'available' || t._id === moveTarget?.table?._id)
              .map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} - {t.area}
                </option>
              ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}