(function(window) {
    const ORDERS_KEY = 'pdaInboundOrders';
    const SELECTED_KEY = 'pdaSelectedInboundOrderId';
    const DEFAULT_ORDERS = [
        {
            id: 'RK-2024-001',
            orderNo: 'RK-2024-001',
            inboundType: '采购入库',
            status: '待入库',
            assignStatus: '已分配',
            assignedContainers: ['TP-001'],
            materials: [
                {
                    code: 'WL-2024-001',
                    name: '物料A',
                    plannedQty: 60,
                    inboundQty: 20,
                    lineItems: [
                        { lineId: '10001', plannedQty: 30, inboundQty: 10 },
                        { lineId: '10002', plannedQty: 30, inboundQty: 10 }
                    ]
                },
                {
                    code: 'WL-2024-002',
                    name: '物料B',
                    plannedQty: 40,
                    inboundQty: 10,
                    lineItems: [
                        { lineId: '10003', plannedQty: 20, inboundQty: 4 },
                        { lineId: '10004', plannedQty: 20, inboundQty: 6 }
                    ]
                }
            ]
        },
        {
            id: 'RK-2024-002',
            orderNo: 'RK-2024-002',
            inboundType: '退料入库',
            status: '入库中',
            assignStatus: '已分配',
            assignedContainers: ['TP-003', 'TP-004'],
            materials: [
                {
                    code: 'WL-2024-003',
                    name: '物料C',
                    plannedQty: 30,
                    inboundQty: 12,
                    lineItems: [
                        { lineId: '10005', plannedQty: 15, inboundQty: 6 },
                        { lineId: '10006', plannedQty: 15, inboundQty: 6 }
                    ]
                },
                {
                    code: 'WL-2024-004',
                    name: '物料D',
                    plannedQty: 24,
                    inboundQty: 6,
                    lineItems: [
                        { lineId: '10007', plannedQty: 24, inboundQty: 6 }
                    ]
                },
                {
                    code: 'WL-2024-005',
                    name: '物料E',
                    plannedQty: 18,
                    inboundQty: 0,
                    lineItems: [
                        { lineId: '10008', plannedQty: 10, inboundQty: 0 },
                        { lineId: '10009', plannedQty: 8, inboundQty: 0 }
                    ]
                }
            ]
        },
        {
            id: 'RK-2024-003',
            orderNo: 'RK-2024-003',
            inboundType: '成品入库',
            status: '待分配',
            assignStatus: '待分配',
            assignedContainers: [],
            materials: [
                {
                    code: 'WL-2024-006',
                    name: '物料F',
                    plannedQty: 80,
                    inboundQty: 0,
                    lineItems: [
                        { lineId: '10010', plannedQty: 80, inboundQty: 0 }
                    ]
                }
            ]
        },
        {
            id: 'RK-2024-004',
            orderNo: 'RK-2024-004',
            inboundType: '采购入库',
            status: '待入库',
            assignStatus: '待分配',
            assignedContainers: [],
            materials: [
                {
                    code: 'WL-2024-007',
                    name: '物料G',
                    plannedQty: 50,
                    inboundQty: 0,
                    lineItems: [
                        { lineId: '10011', plannedQty: 50, inboundQty: 0 }
                    ]
                }
            ]
        },
        {
            id: 'RK-2024-005',
            orderNo: 'RK-2024-005',
            inboundType: '生产入库',
            status: '入库中',
            assignStatus: '已分配',
            assignedContainers: ['TP-008'],
            materials: [
                {
                    code: 'WL-2024-008',
                    name: '物料H',
                    plannedQty: 36,
                    inboundQty: 18,
                    lineItems: [
                        { lineId: '10012', plannedQty: 18, inboundQty: 9 },
                        { lineId: '10013', plannedQty: 18, inboundQty: 9 }
                    ]
                },
                {
                    code: 'WL-2024-009',
                    name: '物料I',
                    plannedQty: 16,
                    inboundQty: 4,
                    lineItems: [
                        { lineId: '10014', plannedQty: 8, inboundQty: 2 },
                        { lineId: '10015', plannedQty: 8, inboundQty: 2 }
                    ]
                }
            ]
        }
    ];
    const DEFAULT_ORDER_MAP = DEFAULT_ORDERS.reduce(function(result, order) {
        result[order.id] = order;
        return result;
    }, {});

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function isAvailable(order) {
        return ['待入库', '入库中'].includes(order.status) && order.assignStatus === '已分配';
    }

    function normalizeLineItems(material, fallbackMaterial) {
        const fallbackLineItems = fallbackMaterial && Array.isArray(fallbackMaterial.lineItems)
            ? fallbackMaterial.lineItems
            : [];

        if (Array.isArray(material.lineItems) && material.lineItems.length) {
            return material.lineItems.map(function(lineItem, index) {
                const fallback = fallbackLineItems.find(function(item) {
                    return item.lineId === lineItem.lineId;
                }) || fallbackLineItems[index] || {};

                return {
                    lineId: lineItem.lineId || fallback.lineId || String(10001 + index),
                    plannedQty: typeof lineItem.plannedQty === 'number'
                        ? lineItem.plannedQty
                        : (typeof fallback.plannedQty === 'number' ? fallback.plannedQty : (material.plannedQty || 0)),
                    inboundQty: typeof lineItem.inboundQty === 'number'
                        ? lineItem.inboundQty
                        : (typeof fallback.inboundQty === 'number' ? fallback.inboundQty : 0)
                };
            });
        }

        if (fallbackLineItems.length) {
            return clone(fallbackLineItems);
        }

        return [{
            lineId: '10001',
            plannedQty: typeof material.plannedQty === 'number' ? material.plannedQty : 0,
            inboundQty: typeof material.inboundQty === 'number' ? material.inboundQty : 0
        }];
    }

    function normalizeMaterials(materials, defaultMaterials) {
        const fallbackMap = (defaultMaterials || []).reduce(function(result, item) {
            result[item.code] = item;
            return result;
        }, {});

        if (!Array.isArray(materials) || !materials.length) {
            return clone(defaultMaterials || []);
        }

        return materials.map(function(material) {
            const fallback = fallbackMap[material.code] || {};
            return {
                code: material.code || fallback.code || '',
                name: material.name || fallback.name || '',
                plannedQty: typeof material.plannedQty === 'number' ? material.plannedQty : (fallback.plannedQty || 0),
                inboundQty: typeof material.inboundQty === 'number' ? material.inboundQty : (fallback.inboundQty || 0),
                lineItems: normalizeLineItems(material, fallback)
            };
        });
    }

    function normalizeOrder(order) {
        const fallback = DEFAULT_ORDER_MAP[order.id] || {};
        return {
            id: order.id || fallback.id || '',
            orderNo: order.orderNo || fallback.orderNo || '',
            inboundType: order.inboundType || fallback.inboundType || '',
            status: order.status || fallback.status || '',
            assignStatus: order.assignStatus || fallback.assignStatus || '',
            assignedContainers: Array.isArray(order.assignedContainers)
                ? order.assignedContainers.slice()
                : clone(fallback.assignedContainers || []),
            materials: normalizeMaterials(order.materials, fallback.materials)
        };
    }

    function getStoredOrders() {
        const raw = sessionStorage.getItem(ORDERS_KEY);
        if (!raw) {
            sessionStorage.setItem(ORDERS_KEY, JSON.stringify(DEFAULT_ORDERS));
            return clone(DEFAULT_ORDERS);
        }

        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                const normalized = parsed.map(normalizeOrder);
                if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
                    sessionStorage.setItem(ORDERS_KEY, JSON.stringify(normalized));
                }
                return normalized;
            }
        } catch (error) {
            // ignore invalid cache and fall back to defaults
        }

        sessionStorage.setItem(ORDERS_KEY, JSON.stringify(DEFAULT_ORDERS));
        return clone(DEFAULT_ORDERS);
    }

    function saveOrders(orders) {
        sessionStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
        return clone(orders);
    }

    function getOrderById(orderId) {
        const order = getStoredOrders().find(function(item) {
            return item.id === orderId;
        });
        return order ? clone(order) : null;
    }

    function getSelectedOrder() {
        const orderId = sessionStorage.getItem(SELECTED_KEY);
        if (!orderId) {
            return null;
        }

        const order = getOrderById(orderId);
        if (!order) {
            sessionStorage.removeItem(SELECTED_KEY);
        }
        return order;
    }

    function updateOrder(orderId, updater) {
        const orders = getStoredOrders();
        const orderIndex = orders.findIndex(function(item) {
            return item.id === orderId;
        });

        if (orderIndex === -1) {
            return null;
        }

        const currentOrder = clone(orders[orderIndex]);
        const nextOrder = typeof updater === 'function'
            ? updater(currentOrder)
            : Object.assign({}, currentOrder, updater);

        orders[orderIndex] = normalizeOrder(nextOrder);
        saveOrders(orders);
        return clone(orders[orderIndex]);
    }

    window.PDAInboundStore = {
        getAllOrders: function() {
            return getStoredOrders().map(clone);
        },
        getAvailableOrders: function() {
            return getStoredOrders().filter(isAvailable).map(clone);
        },
        getOrderById: getOrderById,
        getSelectedOrder: getSelectedOrder,
        setSelectedOrder: function(orderId) {
            const order = getOrderById(orderId);
            if (!order) {
                return null;
            }

            sessionStorage.setItem(SELECTED_KEY, orderId);
            return order;
        },
        clearSelectedOrder: function() {
            sessionStorage.removeItem(SELECTED_KEY);
        },
        updateOrder: updateOrder,
        resetOrders: function() {
            saveOrders(clone(DEFAULT_ORDERS));
            sessionStorage.removeItem(SELECTED_KEY);
        }
    };
})(window);