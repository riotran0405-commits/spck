/**
 * ATK Gear - Order & Delivery Tracking Manager (LocalStorage)
 */
(function () {
    'use strict';

    const ORDERS_KEY = 'atk_orders';

    const STATUS_FLOW = ['pending', 'packing', 'shipping', 'delivered'];

    const STATUS_META = {
        pending: {
            label: 'Chờ xác nhận',
            short: 'Đặt hàng',
            icon: 'bi-receipt',
            badgeClass: 'status-pending',
            desc: 'Đơn hàng đã được tiếp nhận và đang chờ ATK Gear xác nhận.',
            hub: 'Hệ thống ATK Gear Online'
        },
        packing: {
            label: 'Đang đóng gói',
            short: 'Đóng gói',
            icon: 'bi-box-seam',
            badgeClass: 'status-packing',
            desc: 'Nhân viên kho đang kiểm tra chất lượng & đóng gói chống sốc.',
            hub: 'Kho Trung Tâm ATK Gear - TP.HCM'
        },
        shipping: {
            label: 'Đang giao hàng',
            short: 'Đang giao',
            icon: 'bi-truck',
            badgeClass: 'status-shipping',
            desc: 'Đơn hàng đã bàn giao cho đơn vị vận chuyển và đang trên đường đến bạn.',
            hub: 'Bưu cục phát nhanh Express'
        },
        delivered: {
            label: 'Giao thành công',
            short: 'Hoàn tất',
            icon: 'bi-check-circle-fill',
            badgeClass: 'status-delivered',
            desc: 'Đơn hàng đã giao thành công đến người nhận. Bảo hành điện tử đã kích hoạt!',
            hub: 'Đã giao tận tay người nhận'
        },
        cancelled: {
            label: 'Đã hủy',
            short: 'Đã hủy',
            icon: 'bi-x-circle-fill',
            badgeClass: 'status-cancelled',
            desc: 'Đơn hàng đã được hủy theo yêu cầu.',
            hub: 'Hệ thống ATK Gear'
        }
    };

    function formatDateTime(iso) {
        try {
            const d = new Date(iso);
            return d.toLocaleString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        } catch (e) {
            return '';
        }
    }

    function createSampleOrders() {
        const now = Date.now();
        const hour = 3600 * 1000;
        const day = 24 * hour;

        return [
            {
                id: 'ATK-2026-8801',
                trackingCode: 'GHN8801942VN',
                carrier: 'ATK Express 2H',
                status: 'shipping',
                customerName: 'ATK Gamer',
                email: 'demo@atkgear.vn',
                phone: '0901 234 567',
                address: '227 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh',
                paymentMethod: 'COD (Thanh toán khi nhận hàng)',
                subtotal: 2038000,
                shippingFee: 0,
                total: 2038000,
                estimatedDelivery: 'Hôm nay · 18:00 - 20:00',
                createdAt: new Date(now - 6 * hour).toISOString(),
                items: [
                    {
                        name: 'ATK Blazing Sky X1 V2 Series',
                        price: 2038000,
                        qty: 1,
                        img: 'images/x1-v2.jpg'
                    }
                ],
                timeline: [
                    {
                        status: 'shipping',
                        time: new Date(now - 1 * hour).toISOString(),
                        title: 'Shipper đang trên đường giao đến bạn',
                        location: 'Bưu cục Quận 5 - TP.HCM'
                    },
                    {
                        status: 'packing',
                        time: new Date(now - 4 * hour).toISOString(),
                        title: 'Đã kiểm tra QC & đóng gói chống sốc',
                        location: 'Kho Trung Tâm ATK Gear - TP.HCM'
                    },
                    {
                        status: 'pending',
                        time: new Date(now - 6 * hour).toISOString(),
                        title: 'Đặt hàng thành công trên ATK Gear',
                        location: 'Hệ thống ATK Gear Online'
                    }
                ]
            },
            {
                id: 'ATK-2026-8742',
                trackingCode: 'GHN8742118VN',
                carrier: 'Giao Hàng Nhanh',
                status: 'delivered',
                customerName: 'ATK Gamer',
                email: 'demo@atkgear.vn',
                phone: '0901 234 567',
                address: '227 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh',
                paymentMethod: 'Chuyển khoản QR',
                subtotal: 1890000,
                shippingFee: 0,
                total: 1890000,
                estimatedDelivery: 'Đã giao thành công',
                createdAt: new Date(now - 3 * day).toISOString(),
                items: [
                    {
                        name: 'ATK RS7 Pro',
                        price: 1890000,
                        qty: 1,
                        img: 'images/rs7.jpg'
                    }
                ],
                timeline: [
                    {
                        status: 'delivered',
                        time: new Date(now - 1 * day).toISOString(),
                        title: 'Giao hàng thành công · Đã kích hoạt bảo hành 24T',
                        location: '227 Nguyễn Văn Cừ, Quận 5, TP.HCM'
                    },
                    {
                        status: 'shipping',
                        time: new Date(now - 2 * day).toISOString(),
                        title: 'Đơn vị vận chuyển đang giao hàng',
                        location: 'Trung tâm phân loại TP.HCM'
                    },
                    {
                        status: 'packing',
                        time: new Date(now - 2.5 * day).toISOString(),
                        title: 'Hoàn tất đóng gói sản phẩm',
                        location: 'Kho Trung Tâm ATK Gear - TP.HCM'
                    },
                    {
                        status: 'pending',
                        time: new Date(now - 3 * day).toISOString(),
                        title: 'Đặt hàng thành công trên ATK Gear',
                        location: 'Hệ thống ATK Gear Online'
                    }
                ]
            }
        ];
    }

    function initOrders() {
        try {
            const raw = localStorage.getItem(ORDERS_KEY);
            if (!raw) {
                const samples = createSampleOrders();
                localStorage.setItem(ORDERS_KEY, JSON.stringify(samples));
                return samples;
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                const samples = createSampleOrders();
                localStorage.setItem(ORDERS_KEY, JSON.stringify(samples));
                return samples;
            }
            return parsed;
        } catch (err) {
            const samples = createSampleOrders();
            localStorage.setItem(ORDERS_KEY, JSON.stringify(samples));
            return samples;
        }
    }

    function getOrders() {
        return initOrders();
    }

    function saveOrders(orders) {
        localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    }

    function createOrder({ customerName, email = '', phone, address, paymentMethod = 'COD (Thanh toán khi nhận hàng)', items }) {
        const cleanName = String(customerName || '').trim();
        const cleanPhone = String(phone || '').trim();
        const cleanAddr = String(address || '').trim();

        if (!cleanName || cleanName.length < 2) {
            return { success: false, message: 'Vui lòng nhập họ tên người nhận.' };
        }
        if (!cleanPhone || cleanPhone.length < 8) {
            return { success: false, message: 'Vui lòng nhập số điện thoại hợp lệ.' };
        }
        if (!cleanAddr || cleanAddr.length < 6) {
            return { success: false, message: 'Vui lòng nhập địa chỉ giao hàng chi tiết.' };
        }
        if (!Array.isArray(items) || items.length === 0) {
            return { success: false, message: 'Giỏ hàng đang trống.' };
        }

        const subtotal = items.reduce((sum, it) => sum + Number(it.price) * Number(it.qty), 0);
        const shippingFee = subtotal >= 1000000 ? 0 : 30000;
        const total = subtotal + shippingFee;
        const randNum = Math.floor(1000 + Math.random() * 9000);
        const nowIso = new Date().toISOString();

        const order = {
            id: `ATK-2026-${randNum}`,
            trackingCode: `GHN${randNum}${Math.floor(100 + Math.random() * 899)}VN`,
            carrier: shippingFee === 0 ? 'ATK Express 2H' : 'Giao Hàng Nhanh',
            status: 'pending',
            customerName: cleanName,
            email: String(email || '').trim(),
            phone: cleanPhone,
            address: cleanAddr,
            paymentMethod,
            subtotal,
            shippingFee,
            total,
            estimatedDelivery: 'Dự kiến giao trong 1 - 2 ngày tới',
            createdAt: nowIso,
            items: items.map(it => ({
                name: it.name,
                price: Number(it.price),
                qty: Number(it.qty),
                img: it.img
            })),
            timeline: [
                {
                    status: 'pending',
                    time: nowIso,
                    title: 'Đặt hàng thành công · Đang chờ xác nhận',
                    location: 'Hệ thống ATK Gear Online'
                }
            ]
        };

        const orders = getOrders();
        orders.unshift(order);
        saveOrders(orders);

        return { success: true, order, message: `Đặt hàng thành công! Mã đơn: ${order.id}` };
    }

    function advanceOrderStatus(orderId) {
        const orders = getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) return { success: false, message: 'Không tìm thấy đơn hàng.' };

        const curIdx = STATUS_FLOW.indexOf(order.status);
        if (curIdx === -1 || curIdx >= STATUS_FLOW.length - 1) {
            return { success: false, message: 'Đơn hàng đã ở trạng thái cuối cùng.' };
        }

        const nextStatus = STATUS_FLOW[curIdx + 1];
        const meta = STATUS_META[nextStatus];
        order.status = nextStatus;

        if (nextStatus === 'shipping') {
            order.estimatedDelivery = 'Đang trên đường giao · Dự kiến hôm nay';
        } else if (nextStatus === 'delivered') {
            order.estimatedDelivery = 'Đã giao thành công';
        }

        order.timeline = order.timeline || [];
        order.timeline.unshift({
            status: nextStatus,
            time: new Date().toISOString(),
            title: meta.desc,
            location: meta.hub
        });

        saveOrders(orders);
        return { success: true, order, message: `Đã cập nhật đơn ${order.id} sang "${meta.label}".` };
    }

    function cancelOrder(orderId) {
        const orders = getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) return { success: false, message: 'Không tìm thấy đơn hàng.' };

        if (order.status === 'shipping' || order.status === 'delivered') {
            return { success: false, message: 'Không thể hủy đơn hàng đang giao hoặc đã giao.' };
        }
        if (order.status === 'cancelled') {
            return { success: false, message: 'Đơn hàng này đã được hủy trước đó.' };
        }

        order.status = 'cancelled';
        order.estimatedDelivery = 'Đơn hàng đã hủy';
        order.timeline = order.timeline || [];
        order.timeline.unshift({
            status: 'cancelled',
            time: new Date().toISOString(),
            title: 'Đơn hàng đã được hủy theo yêu cầu khách hàng',
            location: 'Hệ thống ATK Gear'
        });

        saveOrders(orders);
        return { success: true, order, message: `Đã hủy đơn hàng ${order.id}.` };
    }

    initOrders();

    window.ATKOrders = {
        ORDERS_KEY,
        STATUS_FLOW,
        STATUS_META,
        getOrders,
        createOrder,
        advanceOrderStatus,
        cancelOrder,
        formatDateTime
    };
})();
