import React, { useContext, useState } from 'react'
import { KeygenLicenseObject } from './types';

interface IKeygenLicense {
    keygenLicense: KeygenLicenseObject;
    setKeygenLicense: React.Dispatch<React.SetStateAction<KeygenLicenseObject>>;
}

const KEYGEN_ACCOUNT_ID = '77316037-4e03-4c00-ba56-c70f7da09323'
const KEYGEN_PRODUCT_ID = 'db4a727b-32f1-42f6-82ce-66a906be9123'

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