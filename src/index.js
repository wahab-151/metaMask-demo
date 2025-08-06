import React from "react";
import ReactDOM from "react-dom";
import { BrowserRouter, Route, Switch, Redirect } from "react-router-dom";
import * as serviceWorker from './registerServiceWorker';

// core components
import Admin from "./layouts/Admin.js";
import Manage from "./layouts/Manage.js"
// import RTL from "layouts/RTL.js";
import { Web3Provider } from "./components/WalletConnector.js";

import "./assets/css/material-dashboard-react.css?v=1.10.0";

ReactDOM.render(
  <Web3Provider>
    <BrowserRouter>
      <Switch>
        <Route path="/client" component={Admin} />
        <Route path="/manage" component={Manage} />
        {/* <Route path="/rtl" component={RTL} /> */}
        <Redirect from="/" to="/client/TokenLock" />
      </Switch>
    </BrowserRouter>
  </Web3Provider>,
  document.getElementById("root")
);

serviceWorker.unregister();