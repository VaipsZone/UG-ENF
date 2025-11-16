document.getElementById("logout-button").addEventListener('click', async () => {
    document.cookie = 'jwt=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    document.location.href = '/login';
});