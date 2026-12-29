export interface ICustomToolBar {
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    handleDeleteRows: () => void
}

export interface IProxy {
    type: 'http' | 'https' | 'socks',
    host: string,
    port: number,
    private: boolean,
    username: string | null,
    password: string | null
}

export interface IProxySetter {
    proxy: IProxy,
    setProxy: React.Dispatch<React.SetStateAction<IProxy>>
}

export interface IFormHandler {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}