import checkDiskSpace, { DiskSpace } from 'check-disk-space'
import {machineId} from 'node-machine-id';
import * as os from 'os'

export const getDiskSpace = async (): Promise<DiskSpace> => {
    const path = os.platform() === 'win32' ? 'c:' : '/';
    // @ts-ignore:next-line
    return await checkDiskSpace.default(path);
}

export const getDeviceId = async (): Promise<string> => {
    const deviceId = await machineId()
    return deviceId
}
