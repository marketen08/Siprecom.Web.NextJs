/**
 * Marca en sessionStorage de que el login con Microsoft que está en curso lo
 * pidió una app (celular o Windows). La pone /app-login justo antes de ir a
 * Microsoft y la consume /auth-callback. sessionStorage y no una cookie: es por
 * pestaña, así que un login web en otra pestaña no la ve.
 */
export const MARCA_LOGIN_APP = "siprecom_login_app"
