export interface ICustomToolBar {
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    handleDeleteRows: () => void
}

export interface IScreenResolutionSetter {
    screenResolution: string,
    setScreenResolution: React.Dispatch<React.SetStateAction<string>>
}

export interface IFormHandler {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}