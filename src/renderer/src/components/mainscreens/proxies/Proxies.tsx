import React from 'react';
import ProxiesDataGrid from './DataGrid';

import './Proxies.scss';

export const parseProxy = (entry: string) => {
    const parts = entry.split('://');
    const restOfUrl = parts[1];
    const protocol = parts[0] === 'socks' ? 'socks' : parts[0];
    const { hostname, port, username, password } = new URL(`http://${restOfUrl}`);
    const privateProxy = (username && password) ? true : false;
    return { protocol, hostname, port, privateProxy, username, password };
};

export default function Proxies() {
    return (
        <div className="proxies-main-container">
            <div className="proxies-header">
                <div>
                    <h2>Proxies</h2>
                    <p>Manage proxy endpoints used for browser sessions and proxy rotation.</p>
                </div>
            </div>
            <div className="proxies-grid-wrap">
                <ProxiesDataGrid />
            </div>
        </div>
    );
}
