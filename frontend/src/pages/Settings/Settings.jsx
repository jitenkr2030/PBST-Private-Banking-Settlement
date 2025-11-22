import React, { useState } from 'react';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [saveStatus, setSaveStatus] = useState(null);

  const [generalSettings, setGeneralSettings] = useState({
    bankName: 'PBST Banking Corporation',
    bankCode: 'PBST001',
    timezone: 'UTC',
    dateFormat: 'YYYY-MM-DD',
    currency: 'USD',
    language: 'en',
    fiscalYearStart: '01',
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
  });

  const [securitySettings, setSecuritySettings] = useState({
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    passwordMinLength: 12,
    passwordRequireUppercase: true,
    passwordRequireLowercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecial: true,
    passwordExpiry: 90,
    twoFactorRequired: true,
    ipWhitelist: '',
    auditLogRetention: 365
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: true,
    transactionAlerts: true,
    loginAlerts: true,
    systemAlerts: true,
    reportGeneration: true,
    dailyDigest: false,
    weeklyReport: true
  });

  const [integrationSettings, setIntegrationSettings] = useState({
    cbdcEnabled: true,
    cbdcEndpoint: 'https://cbdc.central-bank.gov/api/v1',
    interbankEnabled: true,
    interbankEndpoint: 'https://interbank.swift.com/api',
    iso20022Enabled: true,
    rtgsEnabled: true,
    rtgsEndpoint: 'https://rtgs.central-bank.gov/api',
    apiRateLimit: 1000,
    webhookUrl: ''
  });

  const [backupSettings, setBackupSettings] = useState({
    autoBackup: true,
    backupFrequency: 'daily',
    backupTime: '02:00',
    backupRetention: 30,
    backupLocation: 's3://pbst-backups/',
    encryptBackups: true
  });

  const tabs = [
    { id: 'general', label: 'General', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
    { id: 'security', label: 'Security', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
    { id: 'notifications', label: 'Notifications', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
    { id: 'integrations', label: 'Integrations', icon: 'M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z' },
    { id: 'backup', label: 'Backup & Recovery', icon: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4' }
  ];

  const timezones = [
    'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 
    'Europe/Paris', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Singapore'
  ];

  const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CNY', 'SGD', 'AUD', 'CAD'];
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'zh', name: 'Chinese' },
    { code: 'ja', name: 'Japanese' }
  ];

  const handleSave = () => {
    setSaveStatus('saving');
    setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 2000);
    }, 1000);
  };

  const ToggleSwitch = ({ enabled, onChange, label }) => (
    <div className="flex items-center justify-between py-3">
      <span className="text-sm text-gray-700">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!enabled)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          enabled ? 'bg-blue-600' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
          <input
            type="text"
            value={generalSettings.bankName}
            onChange={(e) => setGeneralSettings({ ...generalSettings, bankName: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Bank Code</label>
          <input
            type="text"
            value={generalSettings.bankCode}
            onChange={(e) => setGeneralSettings({ ...generalSettings, bankCode: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
          <select
            value={generalSettings.timezone}
            onChange={(e) => setGeneralSettings({ ...generalSettings, timezone: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {timezones.map(tz => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Date Format</label>
          <select
            value={generalSettings.dateFormat}
            onChange={(e) => setGeneralSettings({ ...generalSettings, dateFormat: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Default Currency</label>
          <select
            value={generalSettings.currency}
            onChange={(e) => setGeneralSettings({ ...generalSettings, currency: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {currencies.map(curr => (
              <option key={curr} value={curr}>{curr}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
          <select
            value={generalSettings.language}
            onChange={(e) => setGeneralSettings({ ...generalSettings, language: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>{lang.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Working Days</label>
        <div className="flex flex-wrap gap-2">
          {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => (
            <button
              key={day}
              type="button"
              onClick={() => {
                const days = generalSettings.workingDays.includes(day)
                  ? generalSettings.workingDays.filter(d => d !== day)
                  : [...generalSettings.workingDays, day];
                setGeneralSettings({ ...generalSettings, workingDays: days });
              }}
              className={`px-4 py-2 rounded-lg capitalize ${
                generalSettings.workingDays.includes(day)
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="space-y-6">
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-sm font-medium text-yellow-800">Security settings affect all users. Changes require administrator approval.</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Session Timeout (minutes)</label>
          <input
            type="number"
            value={securitySettings.sessionTimeout}
            onChange={(e) => setSecuritySettings({ ...securitySettings, sessionTimeout: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            min="5"
            max="120"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Max Login Attempts</label>
          <input
            type="number"
            value={securitySettings.maxLoginAttempts}
            onChange={(e) => setSecuritySettings({ ...securitySettings, maxLoginAttempts: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            min="3"
            max="10"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Password Length</label>
          <input
            type="number"
            value={securitySettings.passwordMinLength}
            onChange={(e) => setSecuritySettings({ ...securitySettings, passwordMinLength: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            min="8"
            max="32"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Password Expiry (days)</label>
          <input
            type="number"
            value={securitySettings.passwordExpiry}
            onChange={(e) => setSecuritySettings({ ...securitySettings, passwordExpiry: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            min="30"
            max="365"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Audit Log Retention (days)</label>
          <input
            type="number"
            value={securitySettings.auditLogRetention}
            onChange={(e) => setSecuritySettings({ ...securitySettings, auditLogRetention: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            min="90"
            max="730"
          />
        </div>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-4">Password Requirements</h4>
        <div className="grid grid-cols-2 gap-4">
          <ToggleSwitch
            enabled={securitySettings.passwordRequireUppercase}
            onChange={(val) => setSecuritySettings({ ...securitySettings, passwordRequireUppercase: val })}
            label="Require Uppercase Letters"
          />
          <ToggleSwitch
            enabled={securitySettings.passwordRequireLowercase}
            onChange={(val) => setSecuritySettings({ ...securitySettings, passwordRequireLowercase: val })}
            label="Require Lowercase Letters"
          />
          <ToggleSwitch
            enabled={securitySettings.passwordRequireNumbers}
            onChange={(val) => setSecuritySettings({ ...securitySettings, passwordRequireNumbers: val })}
            label="Require Numbers"
          />
          <ToggleSwitch
            enabled={securitySettings.passwordRequireSpecial}
            onChange={(val) => setSecuritySettings({ ...securitySettings, passwordRequireSpecial: val })}
            label="Require Special Characters"
          />
        </div>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <ToggleSwitch
          enabled={securitySettings.twoFactorRequired}
          onChange={(val) => setSecuritySettings({ ...securitySettings, twoFactorRequired: val })}
          label="Require Two-Factor Authentication"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">IP Whitelist (comma-separated)</label>
        <textarea
          value={securitySettings.ipWhitelist}
          onChange={(e) => setSecuritySettings({ ...securitySettings, ipWhitelist: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          rows={3}
          placeholder="e.g., 192.168.1.0/24, 10.0.0.1"
        />
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-4">Notification Channels</h4>
        <div className="space-y-1 bg-gray-50 rounded-lg p-4">
          <ToggleSwitch
            enabled={notificationSettings.emailNotifications}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, emailNotifications: val })}
            label="Email Notifications"
          />
          <ToggleSwitch
            enabled={notificationSettings.smsNotifications}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, smsNotifications: val })}
            label="SMS Notifications"
          />
          <ToggleSwitch
            enabled={notificationSettings.pushNotifications}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, pushNotifications: val })}
            label="Push Notifications"
          />
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-4">Alert Types</h4>
        <div className="space-y-1 bg-gray-50 rounded-lg p-4">
          <ToggleSwitch
            enabled={notificationSettings.transactionAlerts}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, transactionAlerts: val })}
            label="Transaction Alerts"
          />
          <ToggleSwitch
            enabled={notificationSettings.loginAlerts}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, loginAlerts: val })}
            label="Login Alerts"
          />
          <ToggleSwitch
            enabled={notificationSettings.systemAlerts}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, systemAlerts: val })}
            label="System Alerts"
          />
          <ToggleSwitch
            enabled={notificationSettings.reportGeneration}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, reportGeneration: val })}
            label="Report Generation Alerts"
          />
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-4">Digest & Reports</h4>
        <div className="space-y-1 bg-gray-50 rounded-lg p-4">
          <ToggleSwitch
            enabled={notificationSettings.dailyDigest}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, dailyDigest: val })}
            label="Daily Digest Email"
          />
          <ToggleSwitch
            enabled={notificationSettings.weeklyReport}
            onChange={(val) => setNotificationSettings({ ...notificationSettings, weeklyReport: val })}
            label="Weekly Summary Report"
          />
        </div>
      </div>
    </div>
  );

  const renderIntegrationSettings = () => (
    <div className="space-y-6">
      {/* CBDC Integration */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">CBDC Integration</h4>
              <p className="text-sm text-gray-500">Central Bank Digital Currency</p>
            </div>
          </div>
          <button
            onClick={() => setIntegrationSettings({ ...integrationSettings, cbdcEnabled: !integrationSettings.cbdcEnabled })}
            className={`px-4 py-2 rounded-lg font-medium ${
              integrationSettings.cbdcEnabled
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {integrationSettings.cbdcEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
        {integrationSettings.cbdcEnabled && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">API Endpoint</label>
            <input
              type="url"
              value={integrationSettings.cbdcEndpoint}
              onChange={(e) => setIntegrationSettings({ ...integrationSettings, cbdcEndpoint: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Interbank Integration */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Interbank Settlement</h4>
              <p className="text-sm text-gray-500">SWIFT / ISO 20022</p>
            </div>
          </div>
          <button
            onClick={() => setIntegrationSettings({ ...integrationSettings, interbankEnabled: !integrationSettings.interbankEnabled })}
            className={`px-4 py-2 rounded-lg font-medium ${
              integrationSettings.interbankEnabled
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {integrationSettings.interbankEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
        {integrationSettings.interbankEnabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Interbank Endpoint</label>
              <input
                type="url"
                value={integrationSettings.interbankEndpoint}
                onChange={(e) => setIntegrationSettings({ ...integrationSettings, interbankEndpoint: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <ToggleSwitch
              enabled={integrationSettings.iso20022Enabled}
              onChange={(val) => setIntegrationSettings({ ...integrationSettings, iso20022Enabled: val })}
              label="Enable ISO 20022 Message Format"
            />
          </div>
        )}
      </div>

      {/* RTGS Integration */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">RTGS Settlement</h4>
              <p className="text-sm text-gray-500">Real-Time Gross Settlement</p>
            </div>
          </div>
          <button
            onClick={() => setIntegrationSettings({ ...integrationSettings, rtgsEnabled: !integrationSettings.rtgsEnabled })}
            className={`px-4 py-2 rounded-lg font-medium ${
              integrationSettings.rtgsEnabled
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {integrationSettings.rtgsEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
        {integrationSettings.rtgsEnabled && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">RTGS Endpoint</label>
            <input
              type="url"
              value={integrationSettings.rtgsEndpoint}
              onChange={(e) => setIntegrationSettings({ ...integrationSettings, rtgsEndpoint: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* API Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">API Rate Limit (req/min)</label>
          <input
            type="number"
            value={integrationSettings.apiRateLimit}
            onChange={(e) => setIntegrationSettings({ ...integrationSettings, apiRateLimit: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Webhook URL</label>
          <input
            type="url"
            value={integrationSettings.webhookUrl}
            onChange={(e) => setIntegrationSettings({ ...integrationSettings, webhookUrl: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="https://your-app.com/webhook"
          />
        </div>
      </div>
    </div>
  );

  const renderBackupSettings = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
        <div>
          <h4 className="font-semibold text-gray-900">Automatic Backups</h4>
          <p className="text-sm text-gray-500">Schedule automatic database backups</p>
        </div>
        <button
          onClick={() => setBackupSettings({ ...backupSettings, autoBackup: !backupSettings.autoBackup })}
          className={`px-4 py-2 rounded-lg font-medium ${
            backupSettings.autoBackup
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {backupSettings.autoBackup ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      {backupSettings.autoBackup && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Backup Frequency</label>
            <select
              value={backupSettings.backupFrequency}
              onChange={(e) => setBackupSettings({ ...backupSettings, backupFrequency: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="hourly">Hourly</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Backup Time</label>
            <input
              type="time"
              value={backupSettings.backupTime}
              onChange={(e) => setBackupSettings({ ...backupSettings, backupTime: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Retention Period (days)</label>
            <input
              type="number"
              value={backupSettings.backupRetention}
              onChange={(e) => setBackupSettings({ ...backupSettings, backupRetention: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min="7"
              max="365"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Backup Location</label>
            <input
              type="text"
              value={backupSettings.backupLocation}
              onChange={(e) => setBackupSettings({ ...backupSettings, backupLocation: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      <ToggleSwitch
        enabled={backupSettings.encryptBackups}
        onChange={(val) => setBackupSettings({ ...backupSettings, encryptBackups: val })}
        label="Encrypt Backups (AES-256)"
      />

      <div className="border-t border-gray-200 pt-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-4">Manual Backup</h4>
        <div className="flex gap-4">
          <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Create Backup Now
          </button>
          <button className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            Restore from Backup
          </button>
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Recent Backups</h4>
        <div className="space-y-2">
          {[
            { date: '2025-11-22 02:00:00', size: '2.4 GB', status: 'success' },
            { date: '2025-11-21 02:00:00', size: '2.3 GB', status: 'success' },
            { date: '2025-11-20 02:00:00', size: '2.3 GB', status: 'success' }
          ].map((backup, i) => (
            <div key={i} className="flex items-center justify-between py-2 px-3 bg-white rounded-lg">
              <div className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full ${backup.status === 'success' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                <span className="text-sm text-gray-700">{backup.date}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-500">{backup.size}</span>
                <button className="text-blue-600 text-sm hover:underline">Download</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
          <p className="text-gray-600 mt-2">Configure system-wide preferences and integrations</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <div className="lg:w-64 flex-shrink-0">
            <nav className="bg-white rounded-xl shadow-sm p-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
                  </svg>
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="bg-white rounded-xl shadow-sm p-6">
              {activeTab === 'general' && renderGeneralSettings()}
              {activeTab === 'security' && renderSecuritySettings()}
              {activeTab === 'notifications' && renderNotificationSettings()}
              {activeTab === 'integrations' && renderIntegrationSettings()}
              {activeTab === 'backup' && renderBackupSettings()}

              {/* Save Button */}
              <div className="mt-8 pt-6 border-t border-gray-200 flex items-center justify-between">
                <div>
                  {saveStatus === 'saved' && (
                    <span className="text-green-600 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Settings saved successfully
                    </span>
                  )}
                </div>
                <button
                  onClick={handleSave}
                  disabled={saveStatus === 'saving'}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {saveStatus === 'saving' ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
