import {createHash} from 'node:crypto';
import {readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const escape = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const id = path => 'D' + createHash('sha256').update(path).digest('hex').slice(0,24);
function componentGuid(path) {
  const bytes = createHash('sha256').update('LearningBase/x64/'+path).digest().subarray(0,16);
  bytes[6] = (bytes[6] & 15) | 0x80;
  bytes[8] = (bytes[8] & 63) | 0x80;
  return bytes.toString('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5');
}
const files = ['node.exe','Node-LICENSE.txt','serve.mjs'];
const components = [];
function directory(source, relative) {
  const dir = relative ? id(relative) : 'INSTALLDIR';
  const entries = relative ? readdirSync(source,{withFileTypes:true}) : [];
  const names = relative ? entries.filter(e=>e.isFile()).map(e=>e.name) : files;
  let content = '';
  if (names.length) {
    // Per-user registry key paths keep component IDs stable when asset file names change.
    const component = 'C'+dir;
    components.push('<ComponentRef Id="'+component+'"/>');
    const resources = names.map(name => {
      const key = !relative && name==='node.exe' ? 'AppExe' : 'F'+id(relative+'/'+name);
      return `<File Id="${key}" Source="${escape(join(!relative && name==='serve.mjs'?'..':source,name))}" Name="${escape(name)}" />`;
    });
    content += `<Component Id="${component}" Guid="${componentGuid(relative)}" Win64="yes">
      <RegistryValue Root="HKCU" Key="Software\\LearningBase\\Components" Name="${dir}" Type="integer" Value="1" KeyPath="yes" />
      ${resources.join('\n')}
      <RemoveFolder Id="R${dir}" On="uninstall" />
    </Component>`;
  }
  if (!relative) content += directory('../site','site');
  for (const entry of entries.filter(e=>e.isDirectory())) {
    content += directory(join(source,entry.name),relative+'/'+entry.name);
  }
  if (!content) return '';
  return `<Directory Id="${dir}" Name="${relative?escape(relative.split('/').at(-1)):'LearningBase'}">${content}</Directory>`;
}
const app = directory('dist','');
writeFileSync('dist/Library.wxs',`<?xml version="1.0" encoding="utf-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
  <Product Id="*" Name="러닝베이스" Manufacturer="Learning Base" Language="1042" Codepage="949"
           Version="1.7.1" UpgradeCode="57BC0DB2-C6AF-4F28-BD2C-B07DE941A98D">
    <Package InstallerVersion="500" Compressed="yes" InstallScope="perUser" InstallPrivileges="limited" SummaryCodepage="949"/>
    <MajorUpgrade AllowSameVersionUpgrades="yes" DowngradeErrorMessage="더 최신 버전이 설치되어 있습니다."/>
    <MediaTemplate EmbedCab="yes" CompressionLevel="high"/>
    <Icon Id="LearningBase.exe" SourceFile="dist/library.ico"/>
    <Property Id="ARPPRODUCTICON" Value="LearningBase.exe"/>
    <Directory Id="TARGETDIR" Name="SourceDir">
      <Directory Id="LocalAppDataFolder">
        <Directory Id="UserPrograms" Name="Programs">${app}</Directory>
      </Directory>
      <Directory Id="DesktopFolder"/>
      <Directory Id="ProgramMenuFolder">
        <Component Id="Launcher" Guid="*" Win64="yes">
          <RegistryValue Root="HKCU" Key="Software\\LearningBase" Name="Shortcuts" Type="integer" Value="1" KeyPath="yes"/>
          <Shortcut Id="Start" Name="러닝베이스" Target="[#AppExe]" Arguments="&quot;[INSTALLDIR]serve.mjs&quot; --desktop" Show="minimized" WorkingDirectory="INSTALLDIR" Icon="LearningBase.exe"/>
          <Shortcut Id="Desktop" Directory="DesktopFolder" Name="러닝베이스" Target="[#AppExe]" Arguments="&quot;[INSTALLDIR]serve.mjs&quot; --desktop" Show="minimized" WorkingDirectory="INSTALLDIR" Icon="LearningBase.exe"/>
        </Component>
      </Directory>
    </Directory>
    <Feature Id="Library" Title="러닝베이스" Level="1">
      <ComponentRef Id="Launcher"/>
      ${components.join('\n')}
    </Feature>
  </Product>
</Wix>`);
