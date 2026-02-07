// PDA首页脚本
document.addEventListener('DOMContentLoaded', function() {
    // 检查登录状态
    const isLoggedIn = sessionStorage.getItem('pdaIsLoggedIn');
    if (!isLoggedIn) {
        // 未登录，跳转到登录页面
        window.location.href = 'login.html';
        return;
    }

    // 显示用户名
    const username = sessionStorage.getItem('pdaUsername');
    if (username) {
        document.getElementById('userName').textContent = username;
    }

    // 更新当前时间
    updateTime();
    setInterval(updateTime, 1000);

    // 退出登录
    document.getElementById('logoutBtn').addEventListener('click', function() {
        if (confirm('确认退出登录？')) {
            // 清除登录状态
            sessionStorage.removeItem('pdaIsLoggedIn');
            sessionStorage.removeItem('pdaUsername');
            // 跳转到登录页
            window.location.href = 'login.html';
        }
    });
});

function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('zh-CN', { hour12: false });
    document.getElementById('currentTime').textContent = timeStr;
}
