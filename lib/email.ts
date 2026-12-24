const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const istEmail = (e: string) => EMAIL.test(e) && e.length <= 254;
