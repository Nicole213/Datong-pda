let selectedOrderId = null;

document.addEventListener('DOMContentLoaded', function() {
    const orders = window.PDAInboundStore.getAvailableOrders();
    const selectedOrder = window.PDAInboundStore.getSelectedOrder();

    if (selectedOrder && orders.some(function(order) { return order.id === selectedOrder.id; })) {
        selectedOrderId = selectedOrder.id;
    }

    document.getElementById('confirmSelectBtn').addEventListener('click', confirmSelection);
    renderOrderList(orders);
    updateActionState();
});

function renderOrderList(orders) {
    const orderCountBadge = document.getElementById('orderCountBadge');
    const orderList = document.getElementById('orderList');
    const emptyState = document.getElementById('emptyState');

    orderCountBadge.textContent = orders.length + ' 单';

    if (orders.length === 0) {
        orderList.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    orderList.innerHTML = orders.map(function(order) {
        const isSelected = selectedOrderId === order.id;
        return `
            <div class="order-option ${isSelected ? 'selected' : ''}" data-order-id="${order.id}">
                <div class="selection-indicator">
                    <span class="selection-dot"></span>
                    <span>${isSelected ? '已选择该入库单' : '点击选择该入库单'}</span>
                </div>
                <div class="order-option-header">
                    <div class="order-option-title">${order.orderNo}</div>
                    <div class="order-option-meta">
                        <span class="order-badge badge-type">${order.inboundType}</span>
                        <span class="order-badge badge-status ${order.status === '入库中' ? 'active' : ''}">${order.status}</span>
                    </div>
                </div>
                <div class="order-materials">
                    ${renderMaterialCards(order.materials)}
                </div>
            </div>
        `;
    }).join('');

    Array.from(orderList.querySelectorAll('.order-option')).forEach(function(card) {
        card.addEventListener('click', function() {
            selectedOrderId = card.dataset.orderId;
            renderOrderList(orders);
            updateActionState();
        });
    });
}

function renderMaterialCards(materials) {
    return materials.map(function(material) {
        return `
            <div class="order-material-card">
                <div class="order-material-top">
                    <div>
                        <div class="order-material-code">${material.code}</div>
                        <div class="order-material-name">${material.name}</div>
                    </div>
                    <div class="order-material-qty">${material.inboundQty}/${material.plannedQty}</div>
                </div>
            </div>
        `;
    }).join('');
}

function updateActionState() {
    document.getElementById('confirmSelectBtn').disabled = !selectedOrderId;
}

function confirmSelection() {
    if (!selectedOrderId) {
        return;
    }

    window.PDAInboundStore.setSelectedOrder(selectedOrderId);
    window.location.href = './入库作业.html';
}