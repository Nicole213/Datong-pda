let pendingContainerCode = '';

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('scanContainerBtn').addEventListener('click', openConfirmModal);
    document.getElementById('containerCode').addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            openConfirmModal();
        }
    });
    document.getElementById('clearContainerBtn').addEventListener('click', function() {
        document.getElementById('containerCode').value = '';
        document.getElementById('containerCode').focus();
    });
    document.getElementById('confirmInboundBtn').addEventListener('click', confirmInbound);
    document.getElementById('cancelConfirmBtn').addEventListener('click', function() {
        closeModal('confirmEmptyPalletModal');
    });
});

function openConfirmModal() {
    const containerCode = document.getElementById('containerCode').value.trim();
    if (!containerCode) {
        alert('请输入容器编码');
        return;
    }

    pendingContainerCode = containerCode;
    document.getElementById('confirmContainerCode').textContent = pendingContainerCode;
    showModal('confirmEmptyPalletModal');
}

function confirmInbound() {
    if (!pendingContainerCode) {
        return;
    }

    closeModal('confirmEmptyPalletModal');
    alert('空托入库完成！\n容器编码：' + pendingContainerCode);
    document.getElementById('containerCode').value = '';
    document.getElementById('containerCode').focus();
    pendingContainerCode = '';
}

function showModal(id) {
    document.getElementById(id).classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}