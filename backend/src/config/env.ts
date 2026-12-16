export interface Env {
    PORT: number;
    PROXMOX_URL: string;
    PROXMOX_NODE: string;
    PROXMOX_TOKEN_ID: string;
    PROXMOX_TOKEN_SECRET: string;
    PROXMOX_INSECURE_TLS: boolean;
}

const REQUIRED = ['PROXMOX_URL', 'PROXMOX_NODE', 'PROXMOX_TOKEN_ID', 'PROXMOX_TOKEN_SECRET'] as const;

export function validateEnv(raw: Record<string, unknown>): Env {
    const missing = REQUIRED.filter((key) => !raw[key]);
    if (missing.length > 0){
        throw new Error(`Variable d'environnement manquante : ${missing.join(', ')}`)
    }
    return {
        PORT: Number(raw.PORT ?? 3000),
        PROXMOX_URL: String(raw.PROXMOX_URL).replace(/\/$/, ''),
        PROXMOX_NODE: String(raw.PROXMOX_NODE),
        PROXMOX_TOKEN_ID: String(raw.PROXMOX_TOKEN_ID),
        PROXMOX_TOKEN_SECRET: String(raw.PROXMOX_TOKEN_SECRET),
        PROXMOX_INSECURE_TLS: raw.PROXMOX_INSECURE_TLS === 'true',
    }
}