export interface KeygenLicenseObject {
    data: KeygenLicenseObjectData;
    meta: KeygenLicenseObjectMeta;
}

export interface KeygenLicenseObjectData {
    id: string;
    type: string;
    attributes: Attributes;
    relationships: Relationships;
    links: DataLinks;
}

export interface Attributes {
    name: string;
    key: string;
    expiry: Date;
    status: string;
    uses: number;
    suspended: boolean;
    scheme: null;
    encrypted: boolean;
    strict: boolean;
    floating: boolean;
    protected: boolean;
    maxMachines: number;
    maxProcesses: number;
    maxCores: null;
    maxUses: null;
    requireHeartbeat: boolean;
    requireCheckIn: boolean;
    lastValidated: Date;
    lastCheckIn: null;
    nextCheckIn: null;
    lastCheckOut: null;
    metadata: Metadata;
    created: Date;
    updated: Date;
}

export interface Metadata {
}

export interface DataLinks {
    self: string;
}

export interface Relationships {
    account: Account;
    product: Account;
    policy: Account;
    group: Account;
    user: Account;
    machines: Machines;
    tokens: Entitlements;
    entitlements: Entitlements;
}

export interface Account {
    links: AccountLinks;
    data: AccountData | null;
}

export interface AccountData {
    type: string;
    id: string;
}

export interface AccountLinks {
    related: string;
}

export interface Entitlements {
    links: AccountLinks;
}

export interface Machines {
    links: AccountLinks;
    meta: MachinesMeta;
}

export interface MachinesMeta {
    cores: number;
    count: number;
}

export interface KeygenLicenseObjectMeta {
    ts: Date;
    valid: boolean;
    detail: string;
    code: string;
    scope: any;
}