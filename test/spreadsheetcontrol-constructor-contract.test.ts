import { afterEach, expect, test } from "vite-plus/test";

import { loadSocialCalc } from "./helpers/socialcalc";
import { installUiShim } from "./helpers/ui";

type PanelField = {
  setting?: string;
  type?: string;
  id: string;
  initialdata?: string;
};

type ReplacementEntry = {
  regex: RegExp;
  replacement: string;
};

type SettingsView = {
  name: string;
  values: {
    sheetspanel?: Record<string, PanelField | string>;
    cellspanel?: Record<string, PanelField | string>;
  };
  oncreate: (spreadsheet: ControlShape, viewobj: SettingsView) => void;
  replacements: Record<string, ReplacementEntry>;
  divStyle: string;
  html: string;
  element?: {
    innerHTML: string;
    style: Record<string, string>;
    firstChild?: { style: Record<string, string> };
  };
};

type TabShape = {
  name: string;
  text: string;
  html: string;
  view?: string;
  oncreate?: ((...args: unknown[]) => unknown) | null;
  onclick?: ((spreadsheet: ControlShape, tabName: string) => void) | null;
  onunclick?: ((...args: unknown[]) => unknown) | null;
  onclickFocus?: string | boolean;
};

type ControlShape = {
  parentNode: unknown;
  spreadsheetDiv: unknown;
  editorDiv: unknown;
  requestedHeight: number;
  requestedWidth: number;
  requestedSpaceBelow: number;
  height: number;
  width: number;
  viewheight: number;
  tabs: TabShape[];
  tabnums: Record<string, number>;
  tabreplacements: Record<string, unknown>;
  currentTab: number;
  views: {
    settings: SettingsView;
    audit: {
      name: string;
      divStyle: string;
      html: string;
      element?: { innerHTML: string };
    };
    clipboard: {
      name: string;
      divStyle: string;
      html: string;
    };
    [key: string]: unknown;
  };
  sortrange: string;
  moverange: string;
  idPrefix: string;
  multipartBoundary: string;
  imagePrefix: string;
  toolbarbackground: string;
  tabbackground: string;
  tabselectedCSS: string;
  tabplainCSS: string;
  toolbartext: string;
  formulabarheight: number;
  statuslineheight: number;
  statuslineCSS: string;
  ExportCallback: unknown;
  sheet: {
    changes: { stack: Array<{ command: string[] }>; tos: number };
    EncodeSheetAttributes: () => Record<string, unknown>;
    EncodeCellAttributes: (coord: string) => Record<string, unknown>;
  };
  context: {
    sheetobj: unknown;
    showGrid: boolean;
    showRCHeaders: boolean;
    cursorsuffix: string;
  };
  editor: {
    context: unknown;
    ecell: { coord: string; row: number; col: number };
    range: { hasrange: boolean; left: number; top: number; right: number; bottom: number };
    range2: { hasrange: boolean; left: number; top: number; right: number; bottom: number };
    cellhandles: { noCursorSuffix?: boolean };
    StatusCallback: Record<string, { func: unknown; params: Record<string, string> }>;
    MoveECellCallback: Record<string, (editor: ControlShape["editor"]) => void>;
    SettingsCallbacks: Record<string, { save: unknown; load: unknown }>;
  };
  formulabuttons: Record<string, { image: string; tooltip: string; command: unknown }>;
  findbuttons: Record<string, { image: string; tooltip: string; command: unknown }>;
  InitializeSpreadsheetControl: (...args: unknown[]) => unknown;
  DoOnResize: (...args: unknown[]) => unknown;
  SizeSSDiv: (...args: unknown[]) => unknown;
  ExecuteCommand: (...args: unknown[]) => unknown;
  CreateSheetHTML: (...args: unknown[]) => unknown;
  CreateSpreadsheetSave: (...args: unknown[]) => unknown;
  DecodeSpreadsheetSave: (...args: unknown[]) => unknown;
  CreateCellHTML: (...args: unknown[]) => unknown;
  CreateCellHTMLSave: (...args: unknown[]) => unknown;
  ParseSheetSave: (...args: unknown[]) => unknown;
  CreateSheetSave: (...args: unknown[]) => unknown;
};

type SCSurface = {
  SpreadsheetControl: (new (idPrefix?: string) => ControlShape) & {
    DoFunctionList: unknown;
    DoMultiline: unknown;
    DoLink: unknown;
    DoSum: unknown;
    SearchUp: unknown;
    SearchDown: unknown;
  };
  Sheet: new () => unknown;
  RenderContext: new (sheet: unknown) => unknown;
  TableEditor: new (context: unknown) => unknown;
  CurrentSpreadsheetControlObject: unknown;
  debug_log?: unknown[];
  SpreadsheetControlStatuslineCallback: unknown;
  SpreadsheetControlSortOnclick: unknown;
  SpreadsheetControlSortSave: unknown;
  SpreadsheetControlSortLoad: unknown;
  SpreadsheetControlCommentOnclick: unknown;
  SpreadsheetControlCommentOnunclick: unknown;
  SpreadsheetControlNamesOnclick: unknown;
  SpreadsheetControlNamesOnunclick: unknown;
  SpreadsheetControlCondFmtOnclick: unknown;
  SpreadsheetControlCondFmtOnunclick: unknown;
  SpreadsheetControlPivotOnclick: unknown;
  SpreadsheetControlPivotOnunclick: unknown;
  SpreadsheetControlClipboardOnclick: unknown;
  LoadPrintSetupFields: (spreadsheet: unknown) => void;
  SettingsControls: { idPrefix?: string };
  SettingControlReset: () => void;
  SettingsControlInitializePanel: (panel: unknown) => void;
  SettingsControlLoadPanel: (panel: unknown, attribs: unknown) => void;
  SpreadsheetControlSettingsSwitch: (target: string) => void;
  CmdGotFocus: (value: unknown) => void;
  GetSpreadsheetControlObject: () => ControlShape;
  SetSpreadsheetControlObject: (control: ControlShape) => void;
};

const EXPECTED_EDIT_TAB_HTML = [
  ' <div id="%id.edittools" style="padding:10px 0px 0px 0px;">',
  '&nbsp;<img id="%id.button_undo" src="%img.undo.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_redo" src="%img.redo.png" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_copy" src="%img.copy.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_cut" src="%img.cut.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_paste" src="%img.paste.png" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_delete" src="%img.delete.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_pasteformats" src="%img.formatpaintbrush.png" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  ' <span id="%id.locktools"><img id="%id.button_lock" src="%img.lock.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_unlock" src="%img.unlock.png" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp;</span> ',
  '<img id="%id.button_filldown" src="%img.filldown.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_fillright" src="%img.fillright.png" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_movefrom" src="%img.movefromoff.gif" style="vertical-align:bottom;">',
  ' <img id="%id.button_movepaste" src="%img.movepasteoff.gif" style="vertical-align:bottom;">',
  ' <img id="%id.button_moveinsert" src="%img.moveinsertoff.gif" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_alignleft" src="%img.alignleft.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_aligncenter" src="%img.aligncenter.png" style="vertical-align:bottom;">',
  ' <img id="%id.button_alignright" src="%img.alignright.png" style="vertical-align:bottom;">',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_borderon" src="%img.borderson.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_borderoff" src="%img.bordersoff.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_swapcolors" src="%img.swapcolors.png" style="vertical-align:bottom;"> ',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_merge" src="%img.mergecells.png" style="vertical-align:bottom;"> ',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_insertrow" src="%img.insertrows.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_insertcol" src="%img.insertcolumns.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_deleterow" src="%img.deleterows.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_deletecol" src="%img.deletecolumns.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_hiderow" src="%img.hiderow.png" style="vertical-align:bottom;"> ',
  ' <img id="%id.button_hidecol" src="%img.hidecol.png" style="vertical-align:bottom;"> ',
  ' &nbsp;<img id="%id.divider_recalc" src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_recalc" src="%img.recalc.png" style="vertical-align:bottom;"> ',
  ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ',
  '<img id="%id.button_protectsheet" src="%img.lock.png" style="vertical-align:bottom;"> ',
  " </div>",
].join("");

const EXPECTED_PRINT_TAB_HTML = [
  '<div id="%id.printtools" style="display:none;padding:10px 0px 0px 0px;">',
  '<label>%loc!Print area!: <input id="%id.print-area" type="text" size="16" placeholder="A1:D20"></label>',
  "&nbsp;&nbsp;",
  '<label>%loc!Repeat rows!: <input id="%id.print-repeatrows" type="text" size="6" placeholder="1:2"></label>',
  "&nbsp;&nbsp;",
  '<label>%loc!Repeat cols!: <input id="%id.print-repeatcols" type="text" size="6" placeholder="A:B"></label>',
  "&nbsp;&nbsp;",
  '<label>%loc!Orientation!: <select id="%id.print-orientation">',
  '<option value="portrait">%loc!Portrait!</option>',
  '<option value="landscape">%loc!Landscape!</option>',
  "</select></label>",
  "&nbsp;&nbsp;",
  '<label>%loc!Scale!: <input id="%id.print-scale" type="number" min="10" max="400" step="1" size="4" value="100">%</label>',
  "&nbsp;&nbsp;",
  '<input id="%id.print-apply" type="button" value="%loc!Apply!" onclick="SocialCalc.ApplyPrintSetup();return false;">',
  '<input id="%id.print-now" type="button" value="%loc!Print!" onclick="SocialCalc.TriggerPrint();return false;">',
  "</div>",
].join("");

const EXPECTED_SETTINGS_TAB_HTML = [
  '<div id="%id.settingstools" style="display:none;">',
  ' <div id="%id.sheetsettingstoolbar" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr><td>',
  '   <div style="%tbt.">%loc!SHEET SETTINGS!:</div>',
  "   </td></tr><tr><td>",
  '   <input id="%id.settings-savesheet" type="button" value="%loc!Save!" onclick="SocialCalc.SettingsControlSave(\'sheet\');">',
  '   <input type="button" value="%loc!Cancel!" onclick="SocialCalc.SettingsControlSave(\'cancel\');">',
  '   <input type="button" value="%loc!Show Cell Settings!" onclick="SocialCalc.SpreadsheetControlSettingsSwitch(\'cell\');return false;">',
  "   </td></tr></table>",
  " </div>",
  ' <div id="%id.cellsettingstoolbar" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr><td>',
  '   <div style="%tbt.">%loc!CELL SETTINGS!: <span id="%id.settingsecell">&nbsp;</span></div>',
  "   </td></tr><tr><td>",
  '  <input id="%id.settings-savecell" type="button" value="%loc!Save!" onclick="SocialCalc.SettingsControlSave(\'cell\');">',
  '  <input type="button" value="%loc!Cancel!" onclick="SocialCalc.SettingsControlSave(\'cancel\');">',
  '  <input type="button" value="%loc!Show Sheet Settings!" onclick="SocialCalc.SpreadsheetControlSettingsSwitch(\'sheet\');return false;">',
  "  </td></tr></table>",
  " </div>",
  "</div>",
].join("");

const EXPECTED_SETTINGS_VIEW_HTML = [
  '<div id="%id.scolorchooser" style="display:none;position:absolute;z-index:20;"></div>',
  '<table cellspacing="0" cellpadding="0">',
  ' <tr><td style="vertical-align:top;">',
  '<table id="%id.sheetsettingstable" style="display:none;" cellspacing="0" cellpadding="0">',
  "<tr>",
  " <td %itemtitle.><br>%loc!Default Format!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Number!</div>",
  '     <span id="%id.formatnumber"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Text!</div>",
  '     <span id="%id.formattext"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Default Alignment!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Text Horizontal!</div>",
  '     <span id="%id.textalignhoriz"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Number Horizontal!</div>",
  '     <span id="%id.numberalignhoriz"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Vertical!</div>",
  '     <span id="%id.alignvert"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Default Font!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Family!</div>",
  '     <span id="%id.fontfamily"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Bold &amp; Italics!</div>",
  '     <span id="%id.fontlook"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Size!</div>",
  '     <span id="%id.fontsize"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Color!</div>",
  '     <div id="%id.textcolor"></div>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Background!</div>",
  '     <div id="%id.bgcolor"></div>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Default Padding!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Top!</div>",
  '     <span id="%id.padtop"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Right!</div>",
  '     <span id="%id.padright"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Bottom!</div>",
  '     <span id="%id.padbottom"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Left!</div>",
  '     <span id="%id.padleft"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Default Column Width!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>&nbsp;</div>",
  '     <span id="%id.colwidth"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Recalculation!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>&nbsp;</div>",
  '     <span id="%id.recalc"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Protection!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>&nbsp;</div>",
  '     <span id="%id.protected"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Dimensions!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Columns!</div>",
  '     <span id="%id.usermaxcol"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Rows!</div>",
  '     <span id="%id.usermaxrow"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "</table>",
  '<table id="%id.cellsettingstable" cellspacing="0" cellpadding="0">',
  "<tr>",
  " <td %itemtitle.><br>%loc!Format!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Number!</div>",
  '     <span id="%id.cformatnumber"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Text!</div>",
  '     <span id="%id.cformattext"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Alignment!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Horizontal!</div>",
  '     <span id="%id.calignhoriz"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Vertical!</div>",
  '     <span id="%id.calignvert"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Font!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Family!</div>",
  '     <span id="%id.cfontfamily"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Bold &amp; Italics!</div>",
  '     <span id="%id.cfontlook"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Size!</div>",
  '     <span id="%id.cfontsize"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Color!</div>",
  '     <div id="%id.ctextcolor"></div>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Background!</div>",
  '     <div id="%id.cbgcolor"></div>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Borders!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0">',
  '    <tr><td %bodypart. colspan="3"><div %parttitle.>%loc!Top Border!</div></td>',
  '     <td %bodypart. colspan="3"><div %parttitle.>%loc!Right Border!</div></td>',
  '     <td %bodypart. colspan="3"><div %parttitle.>%loc!Bottom Border!</div></td>',
  '     <td %bodypart. colspan="3"><div %parttitle.>%loc!Left Border!</div></td>',
  "    </tr><tr>",
  "    <td %bodypart.>",
  '     <input id="%id.cbt-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">',
  "    </td>",
  "    <td %bodypart.>",
  '     <div id="%id.cbt-color"></div>',
  "    </td>",
  "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>",
  "    <td %bodypart.>",
  '     <input id="%id.cbr-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">',
  "    </td>",
  "    <td %bodypart.>",
  '     <div id="%id.cbr-color"></div>',
  "    </td>",
  "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>",
  "    <td %bodypart.>",
  '     <input id="%id.cbb-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">',
  "    </td>",
  "    <td %bodypart.>",
  '     <div id="%id.cbb-color"></div>',
  "    </td>",
  "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>",
  "    <td %bodypart.>",
  '     <input id="%id.cbl-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">',
  "    </td>",
  "    <td %bodypart.>",
  '     <div id="%id.cbl-color"></div>',
  "    </td>",
  "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Padding!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Top!</div>",
  '     <span id="%id.cpadtop"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Right!</div>",
  '     <span id="%id.cpadright"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Bottom!</div>",
  '     <span id="%id.cpadbottom"></span>',
  "    </td>",
  "    <td %bodypart.>",
  "     <div %parttitle.>%loc!Left!</div>",
  '     <span id="%id.cpadleft"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "<tr>",
  " <td %itemtitle.><br>%loc!Protection!:</td>",
  " <td %itembody.>",
  '   <table cellspacing="0" cellpadding="0"><tr>',
  "    <td %bodypart.>",
  "     <div %parttitle.>&nbsp;</div>",
  '     <span id="%id.cunlocked"></span>',
  "    </td>",
  "   </tr></table>",
  " </td>",
  "</tr>",
  "</table>",
  ' </td><td style="vertical-align:top;padding:12px 0px 0px 12px;">',
  '  <div style="width:100px;height:100px;overflow:hidden;border:1px solid black;background-color:#EEE;padding:6px;">',
  '   <table cellspacing="0" cellpadding="0"><tr>',
  '    <td id="sample-text" style="height:100px;width:100px;"><div>%loc!This is a<br>sample!</div><div>-1234.5</div></td>',
  "   </tr></table>",
  "  </div>",
  " </td></tr></table>",
  "<br>",
].join("");

const EXPECTED_SORT_TAB_HTML = [
  ' <div id="%id.sorttools" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr>',
  '   <td style="vertical-align:top;padding-right:4px;width:160px;">',
  '    <div style="%tbt.">%loc!Set Cells To Sort!</div>',
  '    <select id="%id.sortlist" size="1" onfocus="%s.CmdGotFocus(this);"><option selected>[select range]</option><option value="all">Sort All</option></select>',
  '    <input type="button" value="%loc!OK!" onclick="%s.DoCmd(this, \'ok-setsort\');" style="font-size:x-small;">',
  "   </td>",
  '   <td style="vertical-align:middle;padding-right:16px;width:100px;text-align:right;">',
  '    <div style="%tbt.">&nbsp;</div>',
  '    <input type="button" id="%id.sortbutton" value="%loc!Sort Cells! A1:A1" onclick="%s.DoCmd(this, \'dosort\');" style="visibility:hidden;">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:16px;">',
  '    <table cellspacing="0" cellpadding="0"><tr>',
  '     <td style="vertical-align:top;">',
  '      <div style="%tbt.">%loc!Major Sort!</div>',
  '      <select id="%id.majorsort" size="1" onfocus="%s.CmdGotFocus(this);"></select>',
  "     </td><td>",
  '      <input type="radio" name="majorsort" id="%id.majorsortup" value="up" checked><span style="font-size:x-small;color:#555753;">%loc!Up!</span><br>',
  '      <input type="radio" name="majorsort" id="%id.majorsortdown" value="down"><span style="font-size:x-small;color:#555753;">%loc!Down!</span>',
  "     </td>",
  "    </tr></table>",
  "   </td>",
  '   <td style="vertical-align:top;padding-right:16px;">',
  '    <table cellspacing="0" cellpadding="0"><tr>',
  '     <td style="vertical-align:top;">',
  '      <div style="%tbt.">%loc!Minor Sort!</div>',
  '      <select id="%id.minorsort" size="1" onfocus="%s.CmdGotFocus(this);"></select>',
  "     </td><td>",
  '      <input type="radio" name="minorsort" id="%id.minorsortup" value="up" checked><span style="font-size:x-small;color:#555753;">%loc!Up!</span><br>',
  '      <input type="radio" name="minorsort" id="%id.minorsortdown" value="down"><span style="font-size:x-small;color:#555753;">%loc!Down!</span>',
  "     </td>",
  "    </tr></table>",
  "   </td>",
  '   <td style="vertical-align:top;padding-right:16px;">',
  '    <table cellspacing="0" cellpadding="0"><tr>',
  '     <td style="vertical-align:top;">',
  '      <div style="%tbt.">%loc!Last Sort!</div>',
  '      <select id="%id.lastsort" size="1" onfocus="%s.CmdGotFocus(this);"></select>',
  "     </td><td>",
  '      <input type="radio" name="lastsort" id="%id.lastsortup" value="up" checked><span style="font-size:x-small;color:#555753;">%loc!Up!</span><br>',
  '      <input type="radio" name="lastsort" id="%id.lastsortdown" value="down"><span style="font-size:x-small;color:#555753;">%loc!Down!</span>',
  "     </td>",
  "    </tr></table>",
  "   </td>",
  "  </tr></table>",
  " </div>",
].join("");

const EXPECTED_AUDIT_TAB_HTML = [
  '<div id="%id.audittools" style="display:none;">',
  ' <div style="%tbt.">&nbsp;</div>',
  "</div>",
].join("");

const EXPECTED_COMMENT_TAB_HTML = [
  '<div id="%id.commenttools" style="display:none;">',
  '<table cellspacing="0" cellpadding="0"><tr><td>',
  '<textarea id="%id.commenttext" style="font-size:small;height:32px;width:600px;overflow:auto;" onfocus="%s.CmdGotFocus(this);"></textarea>',
  '</td><td style="vertical-align:top;">',
  '&nbsp;<input type="button" value="%loc!Save!" onclick="%s.SpreadsheetControlCommentSet();" style="font-size:x-small;">',
  "</td></tr></table>",
  "</div>",
].join("");

const EXPECTED_NAMES_TAB_HTML = [
  '<div id="%id.namestools" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr>',
  '   <td style="vertical-align:top;padding-right:24px;">',
  '    <div style="%tbt.">%loc!Existing Names!</div>',
  '    <select id="%id.nameslist" size="1" onchange="%s.SpreadsheetControlNamesChangedName();" onfocus="%s.CmdGotFocus(this);"><option selected>[New]</option></select>',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">%loc!Name!</div>',
  '    <input type="text" id="%id.namesname" style="font-size:x-small;width:75px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">%loc!Description!</div>',
  '    <input type="text" id="%id.namesdesc" style="font-size:x-small;width:150px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">%loc!Value!</div>',
  '    <input type="text" id="%id.namesvalue" width="16" style="font-size:x-small;width:100px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;width:100px;">',
  '    <div style="%tbt.">%loc!Set Value To!</div>',
  '    <input type="button" id="%id.namesrangeproposal" value="A1" onclick="%s.SpreadsheetControlNamesSetValue();" style="font-size:x-small;">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">&nbsp;</div>',
  '    <input type="button" value="%loc!Save!" onclick="%s.SpreadsheetControlNamesSave();" style="font-size:x-small;">',
  '    <input type="button" value="%loc!Delete!" onclick="%s.SpreadsheetControlNamesDelete()" style="font-size:x-small;">',
  "   </td>",
  "  </tr></table>",
  "</div>",
].join("");

const EXPECTED_CONDFMT_TAB_HTML = [
  '<div id="%id.condfmttools" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr>',
  '   <td style="vertical-align:top;padding-right:16px;">',
  '    <div style="%tbt.">%loc!Existing Rules!</div>',
  '    <select id="%id.condfmtlist" size="6" style="width:260px;" onchange="%s.SpreadsheetControlCondFmtChangedRule();" onfocus="%s.CmdGotFocus(this);"><option selected value="">[New Rule]</option></select>',
  '    <br><input type="button" value="%loc!Move Up!" onclick="%s.SpreadsheetControlCondFmtMove(\'up\');" style="font-size:x-small;">',
  '    <input type="button" value="%loc!Move Down!" onclick="%s.SpreadsheetControlCondFmtMove(\'down\');" style="font-size:x-small;">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">%loc!Range!</div>',
  '    <input type="text" id="%id.condfmtrange" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">',
  '    <div style="%tbt.">%loc!Rule Type!</div>',
  '    <select id="%id.condfmttype" style="font-size:x-small;width:150px;" onfocus="%s.CmdGotFocus(this);">',
  '     <option value="cellis">%loc!Cell value is!</option>',
  '     <option value="textcontains">%loc!Text contains!</option>',
  '     <option value="textbegins">%loc!Text begins with!</option>',
  '     <option value="textends">%loc!Text ends with!</option>',
  '     <option value="blank">%loc!Is blank!</option>',
  '     <option value="nonblank">%loc!Is not blank!</option>',
  '     <option value="duplicate">%loc!Duplicate values!</option>',
  '     <option value="unique">%loc!Unique values!</option>',
  '     <option value="formula">%loc!Custom formula!</option>',
  "    </select>",
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">%loc!Comparison!</div>',
  '    <select id="%id.condfmtop" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">',
  '     <option value="gt">&gt;</option>',
  '     <option value="ge">&gt;=</option>',
  '     <option value="lt">&lt;</option>',
  '     <option value="le">&lt;=</option>',
  '     <option value="eq">=</option>',
  '     <option value="ne">&lt;&gt;</option>',
  '     <option value="between">%loc!between!</option>',
  "    </select>",
  '    <div style="%tbt.">%loc!Value 1 / Text / Formula!</div>',
  '    <input type="text" id="%id.condfmtvalue1" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">',
  '    <div style="%tbt.">%loc!Value 2 (between)!</div>',
  '    <input type="text" id="%id.condfmtvalue2" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">%loc!Text Color!</div>',
  '    <input type="text" id="%id.condfmtcolor" placeholder="rgb(r,g,b)" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">',
  '    <div style="%tbt.">%loc!Background!</div>',
  '    <input type="text" id="%id.condfmtbgcolor" placeholder="rgb(r,g,b)" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">',
  '    <div style="%tbt.">%loc!Bold!</div>',
  '    <select id="%id.condfmtfont" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">',
  '     <option value="">%loc!Normal!</option>',
  '     <option value="normal bold * *">%loc!Bold!</option>',
  "    </select>",
  "   </td>",
  '   <td style="vertical-align:top;padding-right:6px;">',
  '    <div style="%tbt.">&nbsp;</div>',
  '    <input type="checkbox" id="%id.condfmtstop"> %loc!Stop if true!',
  "    <br>",
  '    <input type="button" value="%loc!Save!" onclick="%s.SpreadsheetControlCondFmtSave();" style="font-size:x-small;">',
  '    <input type="button" value="%loc!Delete!" onclick="%s.SpreadsheetControlCondFmtDelete();" style="font-size:x-small;">',
  "   </td>",
  "  </tr></table>",
  "</div>",
].join("");

const EXPECTED_PIVOT_TAB_HTML = [
  '<div id="%id.pivottools" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr>',
  '   <td style="vertical-align:top;padding-right:12px;">',
  '    <div style="%tbt.">%loc!Existing Pivot Tables!</div>',
  '    <select id="%id.pivotlist" size="1" onchange="%s.SpreadsheetControlPivotChangedSelection();" onfocus="%s.CmdGotFocus(this);"><option selected>[New]</option></select>',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;width:100px;">',
  '    <div style="%tbt.">%loc!Anchor Cell!</div>',
  '    <input type="text" id="%id.pivotanchor" style="font-size:x-small;width:60px;" onfocus="%s.CmdGotFocus(this);">',
  '    <input type="button" id="%id.pivotanchorproposal" value="A1" onclick="%s.SpreadsheetControlPivotSetAnchor();" style="font-size:x-small;">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;width:110px;">',
  '    <div style="%tbt.">%loc!Source Range!</div>',
  '    <input type="text" id="%id.pivotsource" style="font-size:x-small;width:70px;" onfocus="%s.CmdGotFocus(this);">',
  '    <input type="button" id="%id.pivotsourceproposal" value="A1" onclick="%s.SpreadsheetControlPivotSetSource();" style="font-size:x-small;">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;">',
  '    <div style="%tbt.">%loc!Row Fields (comma-sep)!</div>',
  '    <input type="text" id="%id.pivotrowfields" style="font-size:x-small;width:100px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;">',
  '    <div style="%tbt.">%loc!Column Fields (comma-sep)!</div>',
  '    <input type="text" id="%id.pivotcolfields" style="font-size:x-small;width:100px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  "  </tr><tr>",
  '   <td style="vertical-align:top;padding-right:12px;padding-top:6px;">',
  '    <div style="%tbt.">%loc!Value Field!</div>',
  '    <input type="text" id="%id.pivotvaluefield" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;padding-top:6px;">',
  '    <div style="%tbt.">%loc!Aggregation!</div>',
  '    <select id="%id.pivotaggregation" size="1" onfocus="%s.CmdGotFocus(this);">',
  '     <option value="sum" selected>%loc!Sum!</option>',
  '     <option value="count">%loc!Count!</option>',
  '     <option value="counta">%loc!CountA!</option>',
  '     <option value="average">%loc!Average!</option>',
  '     <option value="min">%loc!Min!</option>',
  '     <option value="max">%loc!Max!</option>',
  "    </select>",
  "   </td>",
  '   <td style="vertical-align:top;padding-right:12px;padding-top:6px;">',
  '    <div style="%tbt.">%loc!Filter (field=v1,v2)!</div>',
  '    <input type="text" id="%id.pivotfilter" style="font-size:x-small;width:130px;" onfocus="%s.CmdGotFocus(this);">',
  "   </td>",
  '   <td style="vertical-align:top;padding-top:6px;">',
  '    <div style="%tbt.">&nbsp;</div>',
  '    <label style="font-size:x-small;"><input type="checkbox" id="%id.pivotsubtotals">%loc!Subtotals!</label>&nbsp;',
  '    <label style="font-size:x-small;"><input type="checkbox" id="%id.pivotrowtotals">%loc!Row totals!</label>&nbsp;',
  '    <label style="font-size:x-small;"><input type="checkbox" id="%id.pivotcoltotals">%loc!Grand total!</label>',
  "   </td>",
  "  </tr><tr>",
  '   <td colspan="6" style="vertical-align:top;padding-top:6px;">',
  '    <input type="button" value="%loc!Create/Update!" onclick="%s.SpreadsheetControlPivotSave();" style="font-size:x-small;">',
  '    <input type="button" value="%loc!Refresh!" onclick="%s.SpreadsheetControlPivotRefresh();" style="font-size:x-small;">',
  '    <input type="button" value="%loc!Delete!" onclick="%s.SpreadsheetControlPivotDelete();" style="font-size:x-small;">',
  "   </td>",
  "  </tr></table>",
  "</div>",
].join("");

const EXPECTED_CLIPBOARD_TAB_HTML = [
  '<div id="%id.clipboardtools" style="display:none;">',
  '  <table cellspacing="0" cellpadding="0"><tr>',
  '   <td style="vertical-align:top;padding-right:24px;">',
  '    <div style="%tbt.">',
  "     &nbsp;",
  "    </div>",
  "   </td>",
  "  </tr></table>",
  "</div>",
].join("");

const EXPECTED_CLIPBOARD_VIEW_HTML = [
  ' <div style="font-size:x-small;padding:5px 0px 10px 0px;">',
  "  <b>%loc!Display Clipboard in!:</b>",
  '  <input type="radio" id="%id.clipboardformat-tab" name="%id.clipboardformat" checked onclick="%s.SpreadsheetControlClipboardFormat(\'tab\');"> %loc!Tab-delimited format! &nbsp;',
  '  <input type="radio" id="%id.clipboardformat-csv" name="%id.clipboardformat" onclick="%s.SpreadsheetControlClipboardFormat(\'csv\');"> %loc!CSV format! &nbsp;',
  '  <input type="radio" id="%id.clipboardformat-scsave" name="%id.clipboardformat" onclick="%s.SpreadsheetControlClipboardFormat(\'scsave\');"> %loc!SocialCalc-save format!',
  " </div>",
  ' <input type="button" value="%loc!Load SocialCalc Clipboard With This!" style="font-size:x-small;" onclick="%s.SpreadsheetControlClipboardLoad();">&nbsp; ',
  ' <input type="button" value="%loc!Clear SocialCalc Clipboard!" style="font-size:x-small;" onclick="%s.SpreadsheetControlClipboardClear();">&nbsp; ',
  " <br>",
  ' <textarea id="%id.clipboardtext" style="font-size:small;height:350px;width:800px;overflow:auto;" onfocus="%s.CmdGotFocus(this);"></textarea>',
].join("");

const EXPECTED_FORMAT_NUMBER_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|%loc!Automatic!:general|%loc!Auto w/ commas!:[,]General|[break]:|" +
  "00:00|000:000|0000:0000|00000:00000|[break]:|%loc!Formula!:formula|%loc!Hidden!:hidden|[newcol]:" +
  "1234:0|1,234:#,##0|1,234.5:#,##0.0|1,234.56:#,##0.00|1,234.567:#,##0.000|1,234.5678:#,##0.0000|" +
  "[break]:|1,234%:#,##0%|1,234.5%:#,##0.0%|1,234.56%:#,##0.00%|" +
  "[newcol]:|$1,234:$#,##0|$1,234.5:$#,##0.0|$1,234.56:$#,##0.00|[break]:|" +
  "(1,234):#,##0_);(#,##0)|(1,234.5):#,##0.0_);(#,##0.0)|(1,234.56):#,##0.00_);(#,##0.00)|[break]:|" +
  "($1,234):$#,##0_);($#,##0)|($1,234.5):$#,##0.0_);($#,##0.0)|($1,234.56):$#,##0.00_);($#,##0.00)|" +
  "[newcol]:|1/4/06:m/d/yy|01/04/2006:mm/dd/yyyy|2006-01-04:yyyy-mm-dd|4-Jan-06:d-mmm-yy|04-Jan-2006:dd-mmm-yyyy|January 4, 2006:mmmm d, yyyy|" +
  "[break]:|1\\c23:h:mm|1\\c23 PM:h:mm AM/PM|1\\c23\\c45:h:mm:ss|01\\c23\\c45:hh:mm:ss|26\\c23 (h\\cm):[hh]:mm|69\\c45 (m\\cs):[mm]:ss|69 (s):[ss]|" +
  "[newcol]:|2006-01-04 01\\c23\\c45:yyyy-mm-dd hh:mm:ss|January 4, 2006:mmmm d, yyyy hh:mm:ss|Wed:ddd|Wednesday:dddd|";
const EXPECTED_FORMAT_TEXT_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|%loc!Automatic!:general|%loc!Plain Text!:text-plain|" +
  "HTML:text-html|%loc!Wikitext!:text-wiki|%loc!Link!:text-link|%loc!Formula!:formula|%loc!Hidden!:hidden|";
const EXPECTED_FORMAT_FONTFAMILIES_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|Verdana:Verdana,Arial,Helvetica,sans-serif|" +
  "Arial:arial,helvetica,sans-serif|Courier:'Courier New',Courier,monospace|";
const EXPECTED_FORMAT_FONTLOOK_LIST =
  "[cancel]:|[break]:|%loc!Default!:|%loc!Normal!:normal normal|%loc!Bold!:normal bold|%loc!Italic!:italic normal|" +
  "%loc!Bold Italic!:italic bold";
const EXPECTED_FORMAT_FONTSIZES_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|X-Small:x-small|Small:small|Medium:medium|Large:large|X-Large:x-large|" +
  "[newcol]:|6pt:6pt|7pt:7pt|8pt:8pt|9pt:9pt|10pt:10pt|11pt:11pt|12pt:12pt|14pt:14pt|16pt:16pt|" +
  "[newcol]:|18pt:18pt|20pt:20pt|22pt:22pt|24pt:24pt|28pt:28pt|36pt:36pt|48pt:48pt|72pt:72pt|" +
  "[newcol]:|8 pixels:8px|9 pixels:9px|10 pixels:10px|11 pixels:11px|" +
  "12 pixels:12px|13 pixels:13px|14 pixels:14px|[newcol]:|16 pixels:16px|" +
  "18 pixels:18px|20 pixels:20px|22 pixels:22px|24 pixels:24px|28 pixels:28px|36 pixels:36px|";
const EXPECTED_FORMAT_ALIGN_HORIZ_LIST =
  "[cancel]:|[break]:|%loc!Default!:|%loc!Left!:left|%loc!Center!:center|%loc!Right!:right|";
const EXPECTED_FORMAT_ALIGN_VERT_LIST =
  "[cancel]:|[break]:|%loc!Default!:|%loc!Top!:top|%loc!Middle!:middle|%loc!Bottom!:bottom|";
const EXPECTED_FORMAT_PADSIZES_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|%loc!No padding!:0px|" +
  "[newcol]:|1 pixel:1px|2 pixels:2px|3 pixels:3px|4 pixels:4px|5 pixels:5px|" +
  "6 pixels:6px|7 pixels:7px|8 pixels:8px|[newcol]:|9 pixels:9px|10 pixels:10px|11 pixels:11px|" +
  "12 pixels:12px|13 pixels:13px|14 pixels:14px|16 pixels:16px|" +
  "18 pixels:18px|[newcol]:|20 pixels:20px|22 pixels:22px|24 pixels:24px|28 pixels:28px|36 pixels:36px|";
const EXPECTED_FORMAT_COLWIDTH_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|[newcol]:|" +
  "20 pixels:20|40:40|60:60|80:80|100:100|120:120|140:140|160:160|" +
  "[newcol]:|180 pixels:180|200:200|220:220|240:240|260:260|280:280|300:300|";
const EXPECTED_FORMAT_RECALC_LIST = "[cancel]:|[break]:|%loc!Auto!:|%loc!Manual!:off|";
const EXPECTED_FORMAT_PROTECTED_LIST = "[cancel]:|[break]:|%loc!Unprotected!:|%loc!Protected!:yes|";
const EXPECTED_FORMAT_UNLOCKED_LIST = "[cancel]:|[break]:|%loc!Locked!:|%loc!Unlocked!:y|";
const EXPECTED_FORMAT_MAXDIM_LIST =
  "[cancel]:|[break]:|%loc!Default!:|[custom]:|[newcol]:|" +
  "Unlimited:0|10:10|20:20|30:30|40:40|50:50|60:60|80:80|100:100|";

const restorers: Array<() => void> = [];

afterEach(() => {
  while (restorers.length > 0) {
    restorers.pop()?.();
  }
});

async function loadSC(): Promise<SCSurface> {
  const SC = (await loadSocialCalc({ browser: true })) as unknown as SCSurface;
  installUiShim();
  return SC;
}

test("SpreadsheetControl constructor initializes default state, callbacks, and custom idPrefix", async () => {
  const SC = await loadSC();
  const prevCurrent = SC.CurrentSpreadsheetControlObject;
  const hadDebugLog = Object.hasOwn(SC, "debug_log");
  const prevDebugLog = SC.debug_log;
  restorers.push(() => {
    SC.CurrentSpreadsheetControlObject = prevCurrent;
    if (hadDebugLog) {
      SC.debug_log = prevDebugLog;
    } else {
      delete SC.debug_log;
    }
  });

  delete SC.debug_log;
  const control = new SC.SpreadsheetControl();

  expect(SC.debug_log).toEqual([]);
  expect(SC.CurrentSpreadsheetControlObject).toBe(control);
  expect(control.parentNode).toBeNull();
  expect(control.spreadsheetDiv).toBeNull();
  expect(control.editorDiv).toBeNull();
  expect(control.requestedHeight).toBe(0);
  expect(control.requestedWidth).toBe(0);
  expect(control.requestedSpaceBelow).toBe(0);
  expect(control.height).toBe(0);
  expect(control.width).toBe(0);
  expect(control.viewheight).toBe(0);
  expect(control.tabreplacements).toEqual({});
  expect(control.currentTab).toBe(-1);
  expect(control.sortrange).toBe("");
  expect(control.moverange).toBe("");

  expect(control.idPrefix).toBe("SocialCalc-");
  expect(control.multipartBoundary).toBe("SocialCalcSpreadsheetControlSave");
  expect(control.imagePrefix).toBe("images/sc_");
  expect(control.toolbarbackground).toBe("background-color:#ffffff;");
  expect(control.tabbackground).toBe("background-color:#CCC;");
  expect(control.tabselectedCSS).toBe(
    "font-size:small;padding:6px 30px 6px 8px;color:#FFF;background-color:#404040;cursor:default;border-right:1px solid #CCC;",
  );
  expect(control.tabplainCSS).toBe(
    "font-size:small;padding:6px 30px 6px 8px;color:#FFF;background-color:#808080;cursor:default;border-right:1px solid #CCC;",
  );
  expect(control.toolbartext).toBe("font-size:x-small;font-weight:bold;color:#888");
  expect(control.formulabarheight).toBe(30);
  expect(control.statuslineheight).toBe(20);
  expect(control.statuslineCSS).toBe("font-size:10px;padding:3px 0px;");
  expect(control.ExportCallback).toBeNull();

  expect(control.sheet).toBeInstanceOf(SC.Sheet);
  expect(control.context).toBeInstanceOf(SC.RenderContext);
  expect(control.context.sheetobj).toBe(control.sheet);
  expect(control.context.showGrid).toBe(true);
  expect(control.context.showRCHeaders).toBe(true);
  expect(control.editor).toBeInstanceOf(SC.TableEditor);
  expect(control.editor.context).toBe(control.context);

  expect(control.editor.StatusCallback.statusline).toEqual({
    func: SC.SpreadsheetControlStatuslineCallback,
    params: {
      statuslineid: "SocialCalc-statusline",
      recalcid1: "SocialCalc-divider_recalc",
      recalcid2: "SocialCalc-button_recalc",
      protectid: "SocialCalc-button_protectsheet",
    },
  });
  expect(control.editor.SettingsCallbacks.sort).toEqual({
    save: SC.SpreadsheetControlSortSave,
    load: SC.SpreadsheetControlSortLoad,
  });

  // Existing debug_log is preserved and custom idPrefix flows into statusline IDs.
  SC.debug_log = ["retained"];
  const custom = new SC.SpreadsheetControl("app-");
  expect(SC.debug_log).toEqual(["retained"]);
  expect(SC.CurrentSpreadsheetControlObject).toBe(custom);
  expect(custom.idPrefix).toBe("app-");
  expect(custom.editor.StatusCallback.statusline.params).toEqual({
    statuslineid: "app-statusline",
    recalcid1: "app-divider_recalc",
    recalcid2: "app-button_recalc",
    protectid: "app-button_protectsheet",
  });

  // Passing an empty prefix falls back to the default prefix.
  const emptyPrefix = new SC.SpreadsheetControl("");
  expect(emptyPrefix.idPrefix).toBe("SocialCalc-");
});

test("SpreadsheetControl constructor defines formula and find button specs", async () => {
  const SC = await loadSC();
  const prevCurrent = SC.CurrentSpreadsheetControlObject;
  restorers.push(() => {
    SC.CurrentSpreadsheetControlObject = prevCurrent;
  });

  const control = new SC.SpreadsheetControl();
  expect(control.formulabuttons).toEqual({
    formulafunctions: {
      image: "insertformula.png",
      tooltip: "Functions",
      command: SC.SpreadsheetControl.DoFunctionList,
    },
    multilineinput: {
      image: "listbox.png",
      tooltip: "Multi-line Input Box",
      command: SC.SpreadsheetControl.DoMultiline,
    },
    link: {
      image: "inserthyperlink.png",
      tooltip: "Link Input Box",
      command: SC.SpreadsheetControl.DoLink,
    },
    sum: {
      image: "autosum.png",
      tooltip: "Auto Sum",
      command: SC.SpreadsheetControl.DoSum,
    },
  });
  expect(control.findbuttons).toEqual({
    last: {
      image: "upsearch.png",
      tooltip: "Find Previous",
      command: SC.SpreadsheetControl.SearchUp,
    },
    next: {
      image: "downsearch.png",
      tooltip: "Find Next",
      command: SC.SpreadsheetControl.SearchDown,
    },
  });
});

test("SpreadsheetControl constructor registers all default tabs and exact HTML templates", async () => {
  const SC = await loadSC();
  const prevCurrent = SC.CurrentSpreadsheetControlObject;
  restorers.push(() => {
    SC.CurrentSpreadsheetControlObject = prevCurrent;
  });

  const control = new SC.SpreadsheetControl();
  expect(control.tabnums).toEqual({
    edit: 0,
    print: 1,
    settings: 2,
    sort: 3,
    audit: 4,
    comment: 5,
    names: 6,
    condfmt: 7,
    pivot: 8,
    clipboard: 9,
  });
  expect(control.tabs).toHaveLength(10);

  expect(control.tabs[0]).toEqual({
    name: "edit",
    text: "Edit",
    html: EXPECTED_EDIT_TAB_HTML,
    oncreate: null,
    onclick: null,
  });
  expect(control.tabs[1].name).toBe("print");
  expect(control.tabs[1].text).toBe("Print");
  expect(control.tabs[1].html).toBe(EXPECTED_PRINT_TAB_HTML);
  expect(control.tabs[1].onclickFocus).toBe(true);
  expect(typeof control.tabs[1].onclick).toBe("function");

  expect(control.tabs[2].name).toBe("settings");
  expect(control.tabs[2].text).toBe("Format");
  expect(control.tabs[2].view).toBe("settings");
  expect(control.tabs[2].html).toBe(EXPECTED_SETTINGS_TAB_HTML);
  expect(control.tabs[2].onclickFocus).toBe(true);
  expect(typeof control.tabs[2].onclick).toBe("function");

  expect(control.tabs[3]).toEqual({
    name: "sort",
    text: "Sort",
    html: EXPECTED_SORT_TAB_HTML,
    onclick: SC.SpreadsheetControlSortOnclick,
  });

  expect(control.tabs[4].name).toBe("audit");
  expect(control.tabs[4].text).toBe("Audit");
  expect(control.tabs[4].view).toBe("audit");
  expect(control.tabs[4].html).toBe(EXPECTED_AUDIT_TAB_HTML);
  expect(control.tabs[4].onclickFocus).toBe(true);
  expect(typeof control.tabs[4].onclick).toBe("function");

  expect(control.tabs[5]).toEqual({
    name: "comment",
    text: "Comment",
    html: EXPECTED_COMMENT_TAB_HTML,
    view: "sheet",
    onclick: SC.SpreadsheetControlCommentOnclick,
    onunclick: SC.SpreadsheetControlCommentOnunclick,
  });
  expect(control.tabs[6]).toEqual({
    name: "names",
    text: "Names",
    html: EXPECTED_NAMES_TAB_HTML,
    view: "sheet",
    onclick: SC.SpreadsheetControlNamesOnclick,
    onunclick: SC.SpreadsheetControlNamesOnunclick,
  });
  expect(control.tabs[7]).toEqual({
    name: "condfmt",
    text: "Conditional Formatting",
    html: EXPECTED_CONDFMT_TAB_HTML,
    view: "sheet",
    onclick: SC.SpreadsheetControlCondFmtOnclick,
    onunclick: SC.SpreadsheetControlCondFmtOnunclick,
  });
  expect(control.tabs[8]).toEqual({
    name: "pivot",
    text: "Pivot",
    html: EXPECTED_PIVOT_TAB_HTML,
    view: "sheet",
    onclick: SC.SpreadsheetControlPivotOnclick,
    onunclick: SC.SpreadsheetControlPivotOnunclick,
  });
  expect(control.tabs[9]).toEqual({
    name: "clipboard",
    text: "Clipboard",
    html: EXPECTED_CLIPBOARD_TAB_HTML,
    view: "clipboard",
    onclick: SC.SpreadsheetControlClipboardOnclick,
    onclickFocus: "clipboardtext",
  });
});

test("SpreadsheetControl constructor defines default views, replacements, and settings panels", async () => {
  const SC = await loadSC();
  const prevCurrent = SC.CurrentSpreadsheetControlObject;
  const origInitPanel = SC.SettingsControlInitializePanel;
  restorers.push(() => {
    SC.CurrentSpreadsheetControlObject = prevCurrent;
    SC.SettingsControlInitializePanel = origInitPanel;
  });

  const control = new SC.SpreadsheetControl("cfg-");
  expect(Object.keys(control.views)).toEqual(["settings", "audit", "clipboard"]);

  expect(control.views.audit).toEqual({
    name: "audit",
    divStyle: "border:1px solid black;overflow:auto;",
    html: "Audit Trail",
  });
  expect(control.views.clipboard).toEqual({
    name: "clipboard",
    divStyle: "overflow:auto;",
    html: EXPECTED_CLIPBOARD_VIEW_HTML,
  });

  const settings = control.views.settings;
  expect(settings.name).toBe("settings");
  expect(settings.values).toEqual({});
  expect(settings.divStyle).toBe("border:1px solid black;overflow:auto;");
  expect(settings.html).toBe(EXPECTED_SETTINGS_VIEW_HTML);

  const replacementSummary = Object.fromEntries(
    Object.entries(settings.replacements).map(([key, entry]) => [
      key,
      { source: entry.regex.source, flags: entry.regex.flags, replacement: entry.replacement },
    ]),
  );
  expect(replacementSummary).toEqual({
    itemtitle: {
      source: "%itemtitle\\.",
      flags: "g",
      replacement:
        'style="padding:12px 10px 0px 10px;font-weight:bold;text-align:right;vertical-align:top;font-size:small;"',
    },
    sectiontitle: {
      source: "%sectiontitle\\.",
      flags: "g",
      replacement:
        'style="padding:16px 10px 0px 0px;font-weight:bold;vertical-align:top;font-size:small;color:#C00;"',
    },
    parttitle: {
      source: "%parttitle\\.",
      flags: "g",
      replacement: 'style="font-weight:bold;font-size:x-small;padding:0px 0px 3px 0px;"',
    },
    itembody: {
      source: "%itembody\\.",
      flags: "g",
      replacement: 'style="padding:12px 0px 0px 0px;vertical-align:top;font-size:small;"',
    },
    bodypart: {
      source: "%bodypart\\.",
      flags: "g",
      replacement: 'style="padding:0px 10px 0px 0px;font-size:small;vertical-align:top;"',
    },
  });

  const initializedPanels: unknown[] = [];
  SC.SettingsControlInitializePanel = (panel: unknown) => {
    initializedPanels.push(panel);
  };
  settings.oncreate(control, settings);

  expect(settings.values.sheetspanel).toEqual({
    colorchooser: { id: "cfg-scolorchooser" },
    formatnumber: {
      setting: "numberformat",
      type: "PopupList",
      id: "cfg-formatnumber",
      initialdata: EXPECTED_FORMAT_NUMBER_LIST,
    },
    formattext: {
      setting: "textformat",
      type: "PopupList",
      id: "cfg-formattext",
      initialdata: EXPECTED_FORMAT_TEXT_LIST,
    },
    fontfamily: {
      setting: "fontfamily",
      type: "PopupList",
      id: "cfg-fontfamily",
      initialdata: EXPECTED_FORMAT_FONTFAMILIES_LIST,
    },
    fontlook: {
      setting: "fontlook",
      type: "PopupList",
      id: "cfg-fontlook",
      initialdata: EXPECTED_FORMAT_FONTLOOK_LIST,
    },
    fontsize: {
      setting: "fontsize",
      type: "PopupList",
      id: "cfg-fontsize",
      initialdata: EXPECTED_FORMAT_FONTSIZES_LIST,
    },
    textalignhoriz: {
      setting: "textalignhoriz",
      type: "PopupList",
      id: "cfg-textalignhoriz",
      initialdata: EXPECTED_FORMAT_ALIGN_HORIZ_LIST,
    },
    numberalignhoriz: {
      setting: "numberalignhoriz",
      type: "PopupList",
      id: "cfg-numberalignhoriz",
      initialdata: EXPECTED_FORMAT_ALIGN_HORIZ_LIST,
    },
    alignvert: {
      setting: "alignvert",
      type: "PopupList",
      id: "cfg-alignvert",
      initialdata: EXPECTED_FORMAT_ALIGN_VERT_LIST,
    },
    textcolor: { setting: "textcolor", type: "ColorChooser", id: "cfg-textcolor" },
    bgcolor: { setting: "bgcolor", type: "ColorChooser", id: "cfg-bgcolor" },
    padtop: {
      setting: "padtop",
      type: "PopupList",
      id: "cfg-padtop",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    padright: {
      setting: "padright",
      type: "PopupList",
      id: "cfg-padright",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    padbottom: {
      setting: "padbottom",
      type: "PopupList",
      id: "cfg-padbottom",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    padleft: {
      setting: "padleft",
      type: "PopupList",
      id: "cfg-padleft",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    colwidth: {
      setting: "colwidth",
      type: "PopupList",
      id: "cfg-colwidth",
      initialdata: EXPECTED_FORMAT_COLWIDTH_LIST,
    },
    recalc: {
      setting: "recalc",
      type: "PopupList",
      id: "cfg-recalc",
      initialdata: EXPECTED_FORMAT_RECALC_LIST,
    },
    protected: {
      setting: "protected",
      type: "PopupList",
      id: "cfg-protected",
      initialdata: EXPECTED_FORMAT_PROTECTED_LIST,
    },
    usermaxcol: {
      setting: "usermaxcol",
      type: "PopupList",
      id: "cfg-usermaxcol",
      initialdata: EXPECTED_FORMAT_MAXDIM_LIST,
    },
    usermaxrow: {
      setting: "usermaxrow",
      type: "PopupList",
      id: "cfg-usermaxrow",
      initialdata: EXPECTED_FORMAT_MAXDIM_LIST,
    },
  });
  expect(settings.values.cellspanel).toEqual({
    name: "cell",
    colorchooser: { id: "cfg-scolorchooser" },
    cformatnumber: {
      setting: "numberformat",
      type: "PopupList",
      id: "cfg-cformatnumber",
      initialdata: EXPECTED_FORMAT_NUMBER_LIST,
    },
    cformattext: {
      setting: "textformat",
      type: "PopupList",
      id: "cfg-cformattext",
      initialdata: EXPECTED_FORMAT_TEXT_LIST,
    },
    cfontfamily: {
      setting: "fontfamily",
      type: "PopupList",
      id: "cfg-cfontfamily",
      initialdata: EXPECTED_FORMAT_FONTFAMILIES_LIST,
    },
    cfontlook: {
      setting: "fontlook",
      type: "PopupList",
      id: "cfg-cfontlook",
      initialdata: EXPECTED_FORMAT_FONTLOOK_LIST,
    },
    cfontsize: {
      setting: "fontsize",
      type: "PopupList",
      id: "cfg-cfontsize",
      initialdata: EXPECTED_FORMAT_FONTSIZES_LIST,
    },
    calignhoriz: {
      setting: "alignhoriz",
      type: "PopupList",
      id: "cfg-calignhoriz",
      initialdata: EXPECTED_FORMAT_ALIGN_HORIZ_LIST,
    },
    calignvert: {
      setting: "alignvert",
      type: "PopupList",
      id: "cfg-calignvert",
      initialdata: EXPECTED_FORMAT_ALIGN_VERT_LIST,
    },
    ctextcolor: { setting: "textcolor", type: "ColorChooser", id: "cfg-ctextcolor" },
    cbgcolor: { setting: "bgcolor", type: "ColorChooser", id: "cfg-cbgcolor" },
    cbt: { setting: "bt", type: "BorderSide", id: "cfg-cbt" },
    cbr: { setting: "br", type: "BorderSide", id: "cfg-cbr" },
    cbb: { setting: "bb", type: "BorderSide", id: "cfg-cbb" },
    cbl: { setting: "bl", type: "BorderSide", id: "cfg-cbl" },
    cpadtop: {
      setting: "padtop",
      type: "PopupList",
      id: "cfg-cpadtop",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    cpadright: {
      setting: "padright",
      type: "PopupList",
      id: "cfg-cpadright",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    cpadbottom: {
      setting: "padbottom",
      type: "PopupList",
      id: "cfg-cpadbottom",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    cpadleft: {
      setting: "padleft",
      type: "PopupList",
      id: "cfg-cpadleft",
      initialdata: EXPECTED_FORMAT_PADSIZES_LIST,
    },
    cunlocked: {
      setting: "unlocked",
      type: "PopupList",
      id: "cfg-cunlocked",
      initialdata: EXPECTED_FORMAT_UNLOCKED_LIST,
    },
  });
  expect(initializedPanels).toEqual([settings.values.sheetspanel, settings.values.cellspanel]);
});

test("SpreadsheetControl constructor wires movefrom cursor suffix and tab onclick handlers", async () => {
  const SC = await loadSC();
  const prevCurrent = SC.CurrentSpreadsheetControlObject;
  const origDebugLog = SC.debug_log;
  const origLoadPrint = SC.LoadPrintSetupFields;
  const origReset = SC.SettingControlReset;
  const origLoadPanel = SC.SettingsControlLoadPanel;
  const origSwitch = SC.SpreadsheetControlSettingsSwitch;
  const origFocus = SC.CmdGotFocus;
  const origSettingsPrefix = SC.SettingsControls.idPrefix;
  restorers.push(() => {
    SC.CurrentSpreadsheetControlObject = prevCurrent;
    SC.debug_log = origDebugLog;
    SC.LoadPrintSetupFields = origLoadPrint;
    SC.SettingControlReset = origReset;
    SC.SettingsControlLoadPanel = origLoadPanel;
    SC.SpreadsheetControlSettingsSwitch = origSwitch;
    SC.CmdGotFocus = origFocus;
    SC.SettingsControls.idPrefix = origSettingsPrefix;
  });

  const control = new SC.SpreadsheetControl("hdl-");
  SC.SetSpreadsheetControlObject(control);

  // MoveECellCallback.movefrom cursor suffix boundaries.
  const movefrom = control.editor.MoveECellCallback.movefrom;
  control.editor.range2 = { hasrange: false, left: 3, top: 3, right: 4, bottom: 4 };
  control.editor.cellhandles = { noCursorSuffix: false };
  control.context.cursorsuffix = "insertleft";
  control.editor.ecell = { coord: "A3", row: 3, col: 1 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.range2.hasrange = true;
  control.editor.cellhandles.noCursorSuffix = true;
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.cellhandles.noCursorSuffix = false;
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("insertleft");

  control.editor.ecell = { coord: "F3", row: 3, col: 6 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("insertleft");

  control.editor.ecell = { coord: "E3", row: 3, col: 5 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.ecell = { coord: "C1", row: 1, col: 3 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("insertup");

  control.editor.ecell = { coord: "C6", row: 6, col: 3 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("insertup");

  control.editor.ecell = { coord: "C5", row: 5, col: 3 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.ecell = { coord: "D4", row: 4, col: 4 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.ecell = { coord: "C3", row: 3, col: 3 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.ecell = { coord: "A4", row: 4, col: 1 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  control.editor.ecell = { coord: "D1", row: 1, col: 4 };
  movefrom(control.editor);
  expect(control.context.cursorsuffix).toBe("");

  // Print tab onclick delegates to LoadPrintSetupFields.
  const printCalls: unknown[] = [];
  SC.LoadPrintSetupFields = (s: unknown) => {
    printCalls.push(s);
  };
  control.tabs[control.tabnums.print].onclick?.(control, "print");
  expect(printCalls).toEqual([control]);

  // Settings tab onclick populates ecell, save label (single cell and range), and view height.
  const ecellEl = document.createElement("span");
  ecellEl.id = "hdl-settingsecell";
  const saveCellEl = document.createElement("input");
  saveCellEl.id = "hdl-settings-savecell";
  document.body.appendChild(ecellEl);
  document.body.appendChild(saveCellEl);

  const settingsEvents: Array<unknown[]> = [];
  SC.SettingControlReset = () => settingsEvents.push(["reset"]);
  SC.SettingsControlLoadPanel = (panel: unknown, attribs: unknown) =>
    settingsEvents.push(["load", panel, attribs]);
  SC.SpreadsheetControlSettingsSwitch = (target: string) => settingsEvents.push(["switch", target]);
  control.views.settings.values = {
    sheetspanel: { colorchooser: { id: "hdl-scolorchooser" } },
    cellspanel: { colorchooser: { id: "hdl-scolorchooser" } },
  };
  control.views.settings.element = {
    innerHTML: "",
    style: {},
    firstChild: { style: {} },
  };
  control.viewheight = 420;
  control.editor.ecell = { coord: "B2", row: 2, col: 2 };
  control.editor.range = { hasrange: false, left: 2, top: 2, right: 3, bottom: 4 };
  control.tabs[control.tabnums.settings].onclick?.(control, "settings");
  expect(SC.SettingsControls.idPrefix).toBe("hdl-");
  expect(ecellEl.innerHTML).toBe("B2");
  expect(saveCellEl.value).toBe("Save to: B2");
  expect(control.views.settings.element.style.height).toBe("420px");
  expect(control.views.settings.element.firstChild?.style.height).toBe("420px");
  expect(settingsEvents[0]).toEqual(["reset"]);
  expect(settingsEvents[1]?.[0]).toBe("load");
  expect(settingsEvents[2]?.[0]).toBe("load");
  expect(settingsEvents[3]).toEqual(["switch", "cell"]);

  control.editor.range.hasrange = true;
  control.tabs[control.tabnums.settings].onclick?.(control, "settings");
  expect(saveCellEl.value).toBe("Save to: B2:C4");

  // Audit tab onclick renders command history, undone steps, and debug_log serialization.
  control.views.audit.element = { innerHTML: "" };
  control.sheet.changes = {
    stack: [{ command: ["set A1 value n 1"] }, { command: ["set B1 text t <x>"] }],
    tos: 0,
  };
  const shared = { a: 1 };
  const cyclic: Record<string, unknown> = { label: "top" };
  cyclic.self = cyclic;
  SC.debug_log = ["note", null, [1, "a", { k: "v" }], shared, shared, cyclic];
  const focusCalls: unknown[] = [];
  SC.CmdGotFocus = (val: unknown) => {
    focusCalls.push(val);
  };
  control.tabs[control.tabnums.audit].onclick?.(control, "audit");
  expect(control.views.audit.element.innerHTML).toBe(
    '<table cellspacing="0" cellpadding="0" style="margin-bottom:10px;"><tr><td style="font-size:small;padding:6px;"><b>Audit Trail This Session:</b><br><br>' +
      "set A1 value n 1<br>" +
      '<br></td></tr><tr><td style="font-size:small;background-color:#EEE;padding:6px;">UNDONE STEPS:<br>' +
      "set B1 text t &lt;x&gt;<br>" +
      "note<br>" +
      "null<br>" +
      "[1,'a',{'k':'v'}]<br>" +
      "{'a':1}<br>" +
      "{'a':1}<br>" +
      "{'label':'top','self':{}}<br>" +
      "</td></tr></table>",
  );
  expect(focusCalls).toEqual([true]);

  // When debug_log is absent, audit.onclick omits debug entries cleanly.
  delete SC.debug_log;
  control.sheet.changes = { stack: [], tos: -1 };
  control.tabs[control.tabnums.audit].onclick?.(control, "audit");
  expect(control.views.audit.element.innerHTML).toBe(
    '<table cellspacing="0" cellpadding="0" style="margin-bottom:10px;"><tr><td style="font-size:small;padding:6px;"><b>Audit Trail This Session:</b><br><br>' +
      "</td></tr></table>",
  );
});

test("SpreadsheetControl prototype methods are attached on constructed instances", async () => {
  const SC = await loadSC();
  const prevCurrent = SC.CurrentSpreadsheetControlObject;
  restorers.push(() => {
    SC.CurrentSpreadsheetControlObject = prevCurrent;
  });

  const control = new SC.SpreadsheetControl();
  expect(typeof control.InitializeSpreadsheetControl).toBe("function");
  expect(typeof control.DoOnResize).toBe("function");
  expect(typeof control.SizeSSDiv).toBe("function");
  expect(typeof control.ExecuteCommand).toBe("function");
  expect(typeof control.CreateSheetHTML).toBe("function");
  expect(typeof control.CreateSpreadsheetSave).toBe("function");
  expect(typeof control.DecodeSpreadsheetSave).toBe("function");
  expect(typeof control.CreateCellHTML).toBe("function");
  expect(typeof control.CreateCellHTMLSave).toBe("function");
  expect(typeof control.ParseSheetSave).toBe("function");
  expect(typeof control.CreateSheetSave).toBe("function");
});
