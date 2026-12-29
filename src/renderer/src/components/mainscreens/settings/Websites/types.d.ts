export interface ICustomToolBar {
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    handleDeleteRows: () => void
}

export interface IWebsitesSetter {
    website: string,
    setWebsite: React.Dispatch<React.SetStateAction<string>>
}

export interface IFormHandler {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}