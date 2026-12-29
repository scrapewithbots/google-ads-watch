export interface ICustomToolBar {
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    handleDeleteRows: () => void
}

export interface IKeywordSetter {
    keyword: string,
    setKeyword: React.Dispatch<React.SetStateAction<string>>
}

export interface IFormHandler {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}