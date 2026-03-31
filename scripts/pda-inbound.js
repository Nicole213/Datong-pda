// PDA入库作业脚本
let currentOrder = null;
let currentContainer = null;
let scannedMaterials = [];
let pendingContainerCode = '';
let currentMaterialDraft = null;

document.addEventListener('DOMContentLoaded', function() {
    loadInboundOrder();

    document.getElementById('scanContainerBtn').addEventListener('click', scanContainer);
    document.getElementById('containerCode').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            scanContainer();
        }
    });

    document.getElementById('clearContainerBtn').addEventListener('click', function() {
        document.getElementById('containerCode').value = '';
        document.getElementById('containerCode').focus();
    });

    document.getElementById('scanMaterialBtn').addEventListener('click', scanMaterial);
    document.getElementById('materialCode').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            scanMaterial();
        }
    });

    document.getElementById('clearMaterialBtn').addEventListener('click', function() {
        document.getElementById('materialCode').value = '';
        resetLineQuantityInputs();
        document.getElementById('materialCode').focus();
    });

    document.getElementById('addMaterialBtn').addEventListener('click', addMaterial);
    document.getElementById('confirmBtn').addEventListener('click', confirmPallet);
    document.getElementById('emptyInboundBtn').addEventListener('click', handleEmptyInbound);
    document.getElementById('confirmMismatchBtn').addEventListener('click', continueWithMismatchedContainer);
    document.getElementById('cancelMismatchBtn').addEventListener('click', closeContainerMismatchModal);
});

function loadInboundOrder() {
    const selectedOrder = window.PDAInboundStore.getSelectedOrder();
    if (!selectedOrder) {
        alert('请先选择入库单');
        window.location.href = './选择入库单.html';
        return;
    }

    currentOrder = selectedOrder;
    renderOrderInfo();
}

function renderOrderInfo() {
    document.getElementById('orderNo').textContent = currentOrder.orderNo;
    document.getElementById('orderType').textContent = currentOrder.inboundType;

    const orderStatus = document.getElementById('orderStatus');
    orderStatus.textContent = currentOrder.status;
    orderStatus.className = getStatusClass(currentOrder.status);

    const materialListHtml = currentOrder.materials.map(function(material) {
        return `
            <div class="order-material-item">
                <div class="order-material-head">
                    <div>
                        <div class="order-material-code">${material.code}</div>
                        <div class="order-material-name">${material.name}</div>
                    </div>
                    <div class="order-material-qty">${formatQty(material.inboundQty)}/${formatQty(material.plannedQty)}</div>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('orderMaterialList').innerHTML = materialListHtml;
}

function getStatusClass(status) {
    if (status === '待入库') {
        return 'text-warning';
    }
    if (status === '入库中') {
        return 'text-primary';
    }
    if (status === '已完成') {
        return 'text-success';
    }
    return '';
}

function normalizeQtyNumber(value) {
    return Math.round(Number(value) * 100) / 100;
}

function formatQty(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return '0';
    }

    const normalized = normalizeQtyNumber(value);
    return normalized.toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
}

function parseInboundQtyValue(rawValue) {
    const value = String(rawValue || '').trim();
    if (!value) {
        return { ok: false, empty: true, qty: 0 };
    }

    if (!/^\d*(\.\d*)?$/.test(value) || value === '.') {
        return { ok: false, empty: false, qty: 0 };
    }

    const parts = value.split('.');
    if (parts.length > 2 || (parts[1] && parts[1].length > 2)) {
        return { ok: false, empty: false, qty: 0 };
    }

    const qty = Number(value);
    if (!Number.isFinite(qty) || qty < 0) {
        return { ok: false, empty: false, qty: 0 };
    }

    return { ok: true, empty: false, qty: normalizeQtyNumber(qty) };
}

function scanContainer() {
    const code = document.getElementById('containerCode').value.trim();
    if (!code) {
        alert('请输入容器编码');
        return;
    }

    if (!isAssignedContainer(code)) {
        showContainerMismatchModal(code);
        return;
    }

    applyContainerScan(code);
}

function normalizeContainerCode(code) {
    return (code || '').trim().toUpperCase();
}

function isAssignedContainer(code) {
    const assignedContainers = currentOrder.assignedContainers || [];
    if (!assignedContainers.length) {
        return true;
    }

    const normalizedCode = normalizeContainerCode(code);
    return assignedContainers.some(function(item) {
        return normalizeContainerCode(item) === normalizedCode;
    });
}

function showContainerMismatchModal(code) {
    pendingContainerCode = code;
    document.getElementById('mismatchContainerCode').textContent = code;
    document.getElementById('assignedContainerText').textContent = (currentOrder.assignedContainers || []).join('、') || '未配置';
    document.getElementById('containerMismatchModal').classList.add('active');
}

function closeContainerMismatchModal() {
    pendingContainerCode = '';
    document.getElementById('containerMismatchModal').classList.remove('active');
    document.getElementById('containerCode').focus();
}

function continueWithMismatchedContainer() {
    const code = pendingContainerCode;
    document.getElementById('containerMismatchModal').classList.remove('active');
    pendingContainerCode = '';
    if (code) {
        applyContainerScan(code);
    }
}

function applyContainerScan(code) {
    currentContainer = {
        code: code,
        recommendMaterials: currentOrder.materials
            .map(function(material) {
                return {
                    code: material.code,
                    name: material.name,
                    qty: normalizeQtyNumber(Math.max(material.plannedQty - material.inboundQty, 0))
                };
            })
            .filter(function(material) {
                return material.qty > 0;
            })
    };

    document.getElementById('currentContainer').textContent = currentContainer.code;
    document.getElementById('containerInfo').style.display = 'block';
    document.getElementById('materialScan').style.display = 'block';
    document.getElementById('actionBar').style.display = 'block';

    renderRecommendMaterials();

    document.getElementById('containerCode').value = '';
    document.getElementById('materialCode').focus();
}

function renderRecommendMaterials() {
    const recommendList = document.getElementById('recommendList');
    if (!currentContainer.recommendMaterials.length) {
        recommendList.innerHTML = '<div class="empty-material-tip">当前入库单暂无待入推荐物料，可继续补录或执行异常入库。</div>';
        return;
    }

    recommendList.innerHTML = currentContainer.recommendMaterials.map(function(material) {
        return `
            <div class="material-item">
                <div class="item-header">
                    <span class="item-code">${material.code}</span>
                    <span class="item-qty">推荐入库数：${formatQty(material.qty)}</span>
                </div>
                <div class="item-name">${material.name}</div>
            </div>
        `;
    }).join('');
}

function scanMaterial() {
    const code = document.getElementById('materialCode').value.trim();
    if (!code) {
        alert('请输入物料编码');
        return;
    }

    const orderMaterial = currentOrder.materials.find(function(material) {
        return material.code === code;
    });

    currentMaterialDraft = {
        code: code,
        name: orderMaterial ? orderMaterial.name : '物料名称-' + code,
        lineItems: getMaterialLineItems(orderMaterial)
    };

    renderLineQuantityInputs();
}

function getMaterialLineItems(orderMaterial) {
    if (orderMaterial && Array.isArray(orderMaterial.lineItems) && orderMaterial.lineItems.length) {
        return orderMaterial.lineItems.map(function(lineItem) {
            return {
                lineId: lineItem.lineId,
                plannedQty: lineItem.plannedQty,
                inboundQty: lineItem.inboundQty
            };
        });
    }

    return [{
        lineId: '10001',
        plannedQty: orderMaterial ? orderMaterial.plannedQty : 0,
        inboundQty: orderMaterial ? orderMaterial.inboundQty : 0
    }];
}

function renderLineQuantityInputs() {
    const group = document.getElementById('lineQuantityGroup');
    const list = document.getElementById('lineQuantityList');
    if (!currentMaterialDraft) {
        group.style.display = 'none';
        list.innerHTML = '';
        return;
    }

    list.innerHTML = currentMaterialDraft.lineItems.map(function(lineItem) {
        return `
            <div class="line-quantity-row">
                <div class="line-quantity-row-header">
                    <label class="line-quantity-label" for="lineQty-${lineItem.lineId}">${lineItem.lineId}-入库数量</label>

                </div>
                <input
                    type="number"
                    class="line-quantity-input"
                    id="lineQty-${lineItem.lineId}"
                    data-line-id="${lineItem.lineId}"
                    min="0"
                    step="0.01"
                    inputmode="decimal"
                    value=""
                    placeholder="请输入入库数量（支持2位小数）"
                >
            </div>
        `;
    }).join('');

    group.style.display = 'block';
    const firstInput = document.querySelector('.line-quantity-input');
    if (firstInput) {
        firstInput.focus();
    }
}

function resetLineQuantityInputs() {
    currentMaterialDraft = null;
    document.getElementById('lineQuantityGroup').style.display = 'none';
    document.getElementById('lineQuantityList').innerHTML = '';
}

function addMaterial() {
    if (!currentMaterialDraft) {
        alert('请先扫描物料编码');
        return;
    }

    const quantityInputs = Array.from(document.querySelectorAll('.line-quantity-input'));
    const invalidInput = quantityInputs.find(function(input) {
        const parsedQty = parseInboundQtyValue(input.value);
        return !parsedQty.ok && !parsedQty.empty;
    });

    if (invalidInput) {
        alert('入库数量仅支持整数或2位小数');
        invalidInput.focus();
        return;
    }

    const lineEntries = quantityInputs.map(function(input) {
        const parsedQty = parseInboundQtyValue(input.value);
        return {
            lineId: input.dataset.lineId,
            qty: parsedQty.ok ? parsedQty.qty : 0
        };
    }).filter(function(entry) {
        return entry.qty > 0;
    });

    if (!lineEntries.length) {
        alert('请至少填写一个行ID的入库数量');
        return;
    }

    const totalQty = normalizeQtyNumber(lineEntries.reduce(function(sum, entry) {
        return sum + entry.qty;
    }, 0));

    const existingItem = scannedMaterials.find(function(item) {
        return item.code === currentMaterialDraft.code;
    });

    if (existingItem) {
        existingItem.qty = normalizeQtyNumber(existingItem.qty + totalQty);
        mergeLineEntries(existingItem.lineEntries, lineEntries);
    } else {
        scannedMaterials.push({
            code: currentMaterialDraft.code,
            name: currentMaterialDraft.name,
            qty: totalQty,
            lineEntries: lineEntries.map(function(entry) {
                return { lineId: entry.lineId, qty: entry.qty };
            })
        });
    }

    document.getElementById('scannedMaterials').style.display = 'block';
    renderScannedMaterials();

    document.getElementById('materialCode').value = '';
    resetLineQuantityInputs();
    document.getElementById('materialCode').focus();
}

function mergeLineEntries(targetEntries, newEntries) {
    newEntries.forEach(function(newEntry) {
        const matchedEntry = targetEntries.find(function(item) {
            return item.lineId === newEntry.lineId;
        });

        if (matchedEntry) {
            matchedEntry.qty = normalizeQtyNumber(matchedEntry.qty + newEntry.qty);
        } else {
            targetEntries.push({ lineId: newEntry.lineId, qty: newEntry.qty });
        }
    });
}

function renderScannedMaterials() {
    const html = scannedMaterials.map(function(material, index) {
        const lineSummary = (material.lineEntries || []).map(function(entry) {
            return entry.lineId + '×' + formatQty(entry.qty);
        }).join('，');

        return `
            <div class="scanned-item">
                <div class="item-info">
                    <div class="item-code">${material.code}</div>
                    <div class="item-name">${material.name}</div>
                    <div class="item-line-summary">行ID：${lineSummary}</div>
                </div>
                <span class="item-qty">×${formatQty(material.qty)}</span>
                <button class="delete-btn" onclick="deleteMaterial(${index})">删除</button>
            </div>
        `;
    }).join('');
    document.getElementById('materialList').innerHTML = html;
}

function deleteMaterial(index) {
    scannedMaterials.splice(index, 1);
    renderScannedMaterials();
    if (scannedMaterials.length === 0) {
        document.getElementById('scannedMaterials').style.display = 'none';
    }
}

function confirmPallet() {
    if (!currentContainer) {
        alert('请先扫描容器编码');
        return;
    }

    if (scannedMaterials.length === 0) {
        alert('请先扫描物料');
        return;
    }

    completeInbound('normal');
}

function handleEmptyInbound() {
    if (!currentContainer) {
        alert('请先扫描容器编码');
        return;
    }

    if (scannedMaterials.length > 0) {
        alert('当前已添加物料，请使用“确认组盘”完成正常入库');
        return;
    }

    completeInbound('empty');
}

function completeInbound(mode) {
    const inboundModeText = mode === 'empty' ? '无物料入库（异常）' : '正常组盘入库';
    const inboundQtyMap = scannedMaterials.reduce(function(result, item) {
        result[item.code] = normalizeQtyNumber((result[item.code] || 0) + item.qty);
        return result;
    }, {});
    const inboundLineQtyMap = scannedMaterials.reduce(function(result, item) {
        result[item.code] = result[item.code] || {};
        (item.lineEntries || []).forEach(function(entry) {
            result[item.code][entry.lineId] = normalizeQtyNumber((result[item.code][entry.lineId] || 0) + entry.qty);
        });
        return result;
    }, {});

    const updatedOrder = window.PDAInboundStore.updateOrder(currentOrder.id, function(order) {
        const nextStatus = order.status === '待入库' ? '入库中' : order.status;
        return {
            id: order.id,
            orderNo: order.orderNo,
            inboundType: order.inboundType,
            status: nextStatus,
            assignStatus: order.assignStatus,
            assignedContainers: order.assignedContainers || [],
            materials: order.materials.map(function(material) {
                const addedQty = mode === 'normal' ? (inboundQtyMap[material.code] || 0) : 0;
                const addedLineQtyMap = mode === 'normal' ? (inboundLineQtyMap[material.code] || {}) : {};
                return {
                    code: material.code,
                    name: material.name,
                    plannedQty: material.plannedQty,
                    inboundQty: normalizeQtyNumber(Math.min(material.plannedQty, material.inboundQty + addedQty)),
                    lineItems: (material.lineItems || []).map(function(lineItem) {
                        const addedLineQty = addedLineQtyMap[lineItem.lineId] || 0;
                        return {
                            lineId: lineItem.lineId,
                            plannedQty: lineItem.plannedQty,
                            inboundQty: normalizeQtyNumber(Math.min(lineItem.plannedQty, lineItem.inboundQty + addedLineQty))
                        };
                    })
                };
            })
        };
    });

    if (updatedOrder) {
        currentOrder = updatedOrder;
    }

    alert('入库成功！\n入库单：' + currentOrder.orderNo + '\n容器：' + currentContainer.code + '\n入库方式：' + inboundModeText);
    resetForm();
}

function resetForm() {
    currentContainer = null;
    scannedMaterials = [];
    pendingContainerCode = '';
    resetLineQuantityInputs();
    document.getElementById('containerInfo').style.display = 'none';
    document.getElementById('materialScan').style.display = 'none';
    document.getElementById('scannedMaterials').style.display = 'none';
    document.getElementById('actionBar').style.display = 'none';
    document.getElementById('containerMismatchModal').classList.remove('active');
    document.getElementById('containerCode').value = '';
    document.getElementById('materialCode').value = '';
    document.getElementById('containerCode').focus();
    loadInboundOrder();
}