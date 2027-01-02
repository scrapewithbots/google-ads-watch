import React, { useContext, useState } from 'react'
import { KeygenLicenseObject } from './types';

interface IKeygenLicense {
    keygenLicense: KeygenLicenseObject;
    setKeygenLicense: React.Dispatch<React.SetStateAction<KeygenLicenseObject>>;
}

const KEYGEN_ACCOUNT_ID = '77316037-4e03-4c00-ba56-c70f7da09323'
const KEYGEN_PRODUCT_ID = '4acb5e84-b722-49cf-b108-5bfd08d0ccac'

const KeygenLicenseContext = React.createContext<IKeygenLicense>({} as IKeygenLicense);

const KeygenLicenseProvider = ({ children }: any) => {

    const [keygenLicense, setKeygenLicense] = useState<KeygenLicenseObject>({} as KeygenLicenseObject);

    const KeygenLicense: IKeygenLicense = {
        keygenLicense,
        setKeygenLicense
    }

    return (
        <KeygenLicenseContext.Provider
            value={KeygenLicense}>
            {children}
        </KeygenLicenseContext.Provider>
    )
};

const useKeygenLicense = () => useContext(KeygenLicenseContext)

export { KeygenLicenseProvider, useKeygenLicense }

export { KEYGEN_ACCOUNT_ID, KEYGEN_PRODUCT_ID };