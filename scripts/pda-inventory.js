// PDA盘点作业脚本
let currentPlan = null;
let currentContainer = null;
let materials = [];

const IMAGE_TONES = ['#667eea', '#ff9f43', '#43b05c', '#d05656', '#3e8ed0'];

function normalizeQtyNumber(value) {
    return Math.round(Number(value) * 100) / 100;
}

function formatQty(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return '-';
    }

    const normalized = normalizeQtyNumber(value);
    return normalized.toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
}

function parseInventoryQtyValue(rawValue) {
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

document.addEventListener('DOMContentLoaded', function() {
    loadInventoryPlan();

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
        document.getElementById('materialCode').focus();
    });

    document.getElementById('addMaterialBtn').addEventListener('click', function() {
        showModal('addMaterialModal');
    });

    document.getElementById('completeBtn').addEventListener('click', completeInventory);
    document.getElementById('confirmInventoryBtn').addEventListener('click', confirmInventory);
    document.getElementById('cancelInventoryBtn').addEventListener('click', function() {
        closeModal('inventoryModal');
    });
    document.getElementById('confirmAddBtn').addEventListener('click', confirmAddMaterial);
    document.getElementById('cancelAddBtn').addEventListener('click', function() {
        closeModal('addMaterialModal');
    });
    document.getElementById('closeImagePreviewBtn').addEventListener('click', function() {
        closeModal('imagePreviewModal');
    });
    document.getElementById('imagePreviewModal').addEventListener('click', function(event) {
        if (event.target.id === 'imagePreviewModal') {
            closeModal('imagePreviewModal');
        }
    });
});

function loadInventoryPlan() {
    const activePlan = window.PDAInventoryStore.getActivePlan();
    if (!activePlan || activePlan.status !== '执行中') {
        alert('请先在盘点计划列表中开始或继续盘点计划');
        window.location.href = './盘点计划列表.html';
        return;
    }

    currentPlan = activePlan;
    document.getElementById('planNo').textContent = currentPlan.planNo;
    document.getElementById('planScope').textContent = currentPlan.scope;
    document.getElementById('planStatus').textContent = currentPlan.status;
    document.getElementById('planStatus').className = 'text-primary';
    document.getElementById('planOwner').textContent = currentPlan.owner;
    document.getElementById('planTime').textContent = currentPlan.plannedTime;
    document.getElementById('portBadge').textContent = currentPlan.selectedPort || '盘点口 -';
}

function scanContainer() {
    const code = document.getElementById('containerCode').value.trim();
    if (!code) {
        alert('请输入容器编码');
        return;
    }

    currentContainer = {
        code: code,
        type: '塑料托盘',
        location: '1-5-12-1'
    };

    materials = buildContainerMaterials();

    document.getElementById('currentContainer').textContent = currentContainer.code;
    document.getElementById('containerType').textContent = currentContainer.type;
    document.getElementById('containerLocation').textContent = currentContainer.location;
    document.getElementById('containerInfo').style.display = 'block';
    document.getElementById('materialScan').style.display = 'block';
    document.getElementById('materialList').style.display = 'block';
    document.getElementById('actionBar').style.display = 'block';

    renderMaterials();

    document.getElementById('containerCode').value = '';
    document.getElementById('materialCode').focus();
}

function buildContainerMaterials() {
    return [
        createMaterial({
            code: 'WL-2024-001',
            name: '物料A',
            bookQty: 50,
            inventoryQty: null,
            isInventoried: false,
            status: 'pending',
            imageTone: IMAGE_TONES[0]
        }),
        createMaterial({
            code: 'WL-2024-002',
            name: '物料B',
            bookQty: 30,
            inventoryQty: null,
            isInventoried: false,
            status: 'pending',
            imageTone: IMAGE_TONES[1]
        }),
        createMaterial({
            code: 'WL-2024-018',
            name: '辅料标签卷',
            bookQty: 0,
            inventoryQty: null,
            needInventory: false,
            isInventoried: true,
            status: 'not-required',
            imageTone: IMAGE_TONES[2]
        })
    ];
}

function createMaterial(config) {
    const material = Object.assign({
        code: '',
        name: '',
        bookQty: 0,
        inventoryQty: null,
        isInventoried: false,
        status: 'pending',
        isNew: false,
        needInventory: true,
        highlighted: false,
        imageTone: IMAGE_TONES[0],
        imageUrl: ''
    }, config || {});

    if (!material.imageUrl) {
        material.imageUrl = createMaterialImageDataUri(material.code, material.name, material.imageTone);
    }

    return material;
}

function createMaterialImageDataUri(code, name, tone) {
    const displayCode = escapeHtml(code || '未命名物料');
    const displayName = escapeHtml(name || '物料图片');
    const accent = tone || IMAGE_TONES[0];
    const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">',
        '<defs>',
        '<linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">',
        '<stop offset="0%" stop-color="#ffffff"/>',
        '<stop offset="100%" stop-color="#eef2ff"/>',
        '</linearGradient>',
        '</defs>',
        '<rect width="320" height="240" rx="24" fill="url(#bg)"/>',
        '<rect x="24" y="24" width="272" height="192" rx="18" fill="' + accent + '" opacity="0.16"/>',
        '<circle cx="250" cy="72" r="32" fill="' + accent + '" opacity="0.26"/>',
        '<rect x="42" y="58" width="146" height="18" rx="9" fill="' + accent + '" opacity="0.24"/>',
        '<rect x="42" y="94" width="184" height="76" rx="14" fill="#ffffff" opacity="0.95"/>',
        '<text x="42" y="140" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#2f3268">', displayCode, '</text>',
        '<text x="42" y="198" font-family="Arial, sans-serif" font-size="18" fill="#4a5570">', displayName, '</text>',
        '</svg>'
    ].join('');

    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function renderMaterials() {
    const html = materials.map(function(material, index) {
        const needInventory = material.needInventory !== false;
        const isNewTag = material.isNew ? '<span class="material-tag new">新增</span>' : '';
        const statusText = getMaterialStatusText(material);
        const statusClass = needInventory ? material.status : 'not-required';
        const diff = material.inventoryQty !== null ? normalizeQtyNumber(material.inventoryQty - material.bookQty) : 0;
        const diffClass = diff > 0 ? 'diff-positive' : (diff < 0 ? 'diff-negative' : '');
        const diffText = diff > 0 ? '+' + formatQty(diff) : formatQty(diff);

        let inventoryResult = '-';
        let resultClass = '';
        if (material.inventoryQty !== null) {
            if (diff > 0) {
                inventoryResult = '盘盈';
                resultClass = 'diff-positive';
            } else if (diff < 0) {
                inventoryResult = '盘亏';
                resultClass = 'diff-negative';
            } else {
                inventoryResult = '正常';
            }
        }

        return `
            <div class="material-card ${material.highlighted ? 'highlighted' : ''} ${needInventory && material.isInventoried ? 'inventoried' : ''} ${!needInventory ? 'no-inventory' : ''}">
                <div class="material-card-body">
                    <button type="button" class="material-thumb-btn" onclick="openImagePreview(${index})">
                        <img class="material-thumb" src="${material.imageUrl}" alt="${escapeHtml(material.code)}物料图片">
                        <span class="material-thumb-tip">点击查看大图</span>
                    </button>
                    <div class="material-main">
                        <div class="material-header">
                            <span class="material-code">${escapeHtml(material.code)}${isNewTag}</span>
                            <span class="material-status ${statusClass}">${statusText}</span>
                        </div>
                        <div class="material-name">${escapeHtml(material.name)}</div>
                        ${needInventory ? `
                            <div class="material-info">
                                <label>账面数量：</label>
                                <span>${formatQty(material.bookQty)}</span>
                            </div>
                            <div class="material-info">
                                <label>盘点数量：</label>
                                <span>${material.inventoryQty !== null ? formatQty(material.inventoryQty) : '-'}</span>
                            </div>
                            ${material.inventoryQty !== null ? `
                                <div class="material-info">
                                    <label>盘点差异：</label>
                                    <span class="${diffClass}">${diffText}</span>
                                </div>
                                <div class="material-info">
                                    <label>盘点结果：</label>
                                    <span class="${resultClass}">${inventoryResult}</span>
                                </div>
                            ` : ''}
                            <button class="inventory-btn" onclick="showInventoryModal(${index})" ${material.isInventoried ? 'disabled' : ''}>
                                ${material.isInventoried ? '已盘点' : '盘点'}
                            </button>
                        ` : `
                            <div class="material-note no-inventory-note">该物料不在本次盘点范围内，无需盘点。</div>
                        `}
                    </div>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('materials').innerHTML = html;
}

function getMaterialStatusText(material) {
    if (material.needInventory === false) {
        return '无需盘点';
    }
    return material.isInventoried ? '已盘点' : '待盘点';
}

function highlightMaterial(code) {
    materials.forEach(function(item) {
        item.highlighted = (item.code === code);
    });
    renderMaterials();

    setTimeout(function() {
        const highlighted = document.querySelector('.material-card.highlighted');
        if (highlighted) {
            highlighted.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, 100);
}

function scanMaterial() {
    const code = document.getElementById('materialCode').value.trim();
    if (!code) {
        alert('请输入物料编码');
        return;
    }

    const materialIndex = materials.findIndex(function(material) {
        return material.code === code;
    });

    if (materialIndex === -1) {
        materials.push(createMaterial({
            code: code,
            name: '物料名称-' + code,
            bookQty: 0,
            inventoryQty: null,
            isInventoried: false,
            status: 'pending',
            isNew: true,
            imageTone: IMAGE_TONES[materials.length % IMAGE_TONES.length]
        }));

        renderMaterials();
        showInventoryModal(materials.length - 1);
    } else {
        const material = materials[materialIndex];
        highlightMaterial(code);

        if (material.needInventory === false) {
            alert('该物料不在本次盘点范围内，无需盘点。');
            document.getElementById('materialCode').value = '';
            return;
        }

        if (material.isInventoried) {
            if (!confirm('该物料已盘点，是否重新盘点？')) {
                document.getElementById('materialCode').value = '';
                return;
            }
        }

        showInventoryModal(materialIndex);
    }

    document.getElementById('materialCode').value = '';
}

function showInventoryModal(index) {
    const material = materials[index];
    if (!material || material.needInventory === false) {
        return;
    }

    document.getElementById('modalMaterialCode').textContent = material.code;
    document.getElementById('modalMaterialName').textContent = material.name;
    document.getElementById('modalBookQty').textContent = formatQty(material.bookQty);

    if (material.isNew) {
        document.getElementById('inventoryQty').value = '';
    } else {
        document.getElementById('inventoryQty').value = material.inventoryQty !== null ? formatQty(material.inventoryQty) : formatQty(material.bookQty);
    }

    showModal('inventoryModal');
    window.currentMaterialIndex = index;

    setTimeout(function() {
        const input = document.getElementById('inventoryQty');
        input.focus();
        if (input.value) {
            input.select();
        }
    }, 100);
}

function openImagePreview(index) {
    const material = materials[index];
    if (!material) {
        return;
    }

    document.getElementById('previewImage').src = material.imageUrl;
    document.getElementById('previewMaterialCode').textContent = material.code;
    document.getElementById('previewMaterialName').textContent = material.name;
    showModal('imagePreviewModal');
}

function confirmInventory() {
    const index = window.currentMaterialIndex;
    const qtyInput = document.getElementById('inventoryQty').value;

    if (qtyInput === '' || qtyInput === null) {
        alert('请输入盘点数量');
        return;
    }

    const parsedQty = parseInventoryQtyValue(qtyInput);
    if (!parsedQty.ok) {
        alert('请输入有效数量，最多支持2位小数');
        return;
    }

    materials[index].inventoryQty = parsedQty.qty;
    materials[index].isInventoried = true;
    materials[index].status = 'completed';
    materials[index].highlighted = false;

    closeModal('inventoryModal');
    renderMaterials();
}

function confirmAddMaterial() {
    const code = document.getElementById('newMaterialCode').value.trim();
    const parsedQty = parseInventoryQtyValue(document.getElementById('newMaterialQty').value);

    if (!code) {
        alert('请扫描物料编码');
        return;
    }

    if (!parsedQty.ok || parsedQty.qty <= 0) {
        alert('请输入有效数量，最多支持2位小数');
        return;
    }

    materials.push(createMaterial({
        code: code,
        name: '物料名称-' + code,
        bookQty: 0,
        inventoryQty: parsedQty.qty,
        isInventoried: true,
        status: 'completed',
        imageTone: IMAGE_TONES[materials.length % IMAGE_TONES.length]
    }));

    closeModal('addMaterialModal');
    renderMaterials();
    document.getElementById('newMaterialCode').value = '';
    document.getElementById('newMaterialQty').value = '1';
}

function completeInventory() {
    const pending = materials.filter(function(material) {
        return material.needInventory !== false && !material.isInventoried;
    });
    if (pending.length > 0) {
        if (!confirm('还有' + pending.length + '个物料未盘点，确认完成盘点？\n未盘点的物料将按盘点数量为0处理。')) {
            return;
        }

        pending.forEach(function(material) {
            material.inventoryQty = 0;
            material.isInventoried = true;
            material.status = 'completed';
        });

        renderMaterials();
    }

    executeDirectInbound();
}

function executeDirectInbound() {
    alert('入库任务生成成功！\n盘点计划：' + currentPlan.planNo + '\n容器：' + currentContainer.code + '\n已直接执行入库。');
    resetForm();
}

function resetForm() {
    currentContainer = null;
    materials = [];
    document.getElementById('containerInfo').style.display = 'none';
    document.getElementById('materialScan').style.display = 'none';
    document.getElementById('materialList').style.display = 'none';
    document.getElementById('actionBar').style.display = 'none';
    document.getElementById('containerCode').focus();
    loadInventoryPlan();
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showModal(id) {
    document.getElementById(id).classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    if (id === 'inventoryModal') {
        window.currentMaterialIndex = null;
    }
    if (id === 'imagePreviewModal') {
        document.getElementById('previewImage').src = '';
    }
}