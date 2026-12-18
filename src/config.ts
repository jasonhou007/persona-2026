const raw = import.meta.env.VITE_PUBLIC_URL;

/** 构建时配置的公开地址（去掉末尾斜杠）；未配置为 null。 */
export const PUBLIC_URL: string | null = raw ? raw.trim().replace(/\/+$/, '') : null;
