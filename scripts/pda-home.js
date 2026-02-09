// PDA首页脚本
document.addEventListener('DOMContentLoaded', function() {
    // 直接显示系统首页，不进行登录验证

    // 设置默认用户名
    document.getElementById('userName').textContent = '操作员';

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
            window.location.href = 'pages/login.html';
        }
    });
});

function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('zh-CN', { hour12: false });
    document.getElementById('currentTime').textContent = timeStr;
}
