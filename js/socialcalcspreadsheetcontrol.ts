// In-place TypeScript conversion of socialcalcspreadsheetcontrol.js (SocialCalc global script).
// Ambient API types live in socialcalcspreadsheetcontrol.d.ts (referenced by dist/SocialCalc.d.ts).
// Vite+ strips types with Oxc before UMD concat — no runtime tax.
// Typechecked core after removing @ts-nocheck.

// Opt-in to TypeScript strict checking (noImplicitAny, strictNullChecks) via r2scout config.
//
// SocialCalcSpreadsheetControl
//
/*
// The code module of the SocialCalc package that lets you embed a spreadsheet
// control with toolbar, etc., into a web page.
//
// (c) Copyright 2008, 2009, 2010 Socialtext, Inc.
// All Rights Reserved.
//


/*

LEGAL NOTICES REQUIRED BY THE COMMON PUBLIC ATTRIBUTION LICENSE:

EXHIBIT A. Common Public Attribution License Version 1.0.

The contents of this file are subject to the Common Public Attribution License Version 1.0 (the 
"License"); you may not use this file except in compliance with the License. You may obtain a copy 
of the License at http://socialcalc.org. The License is based on the Mozilla Public License Version 1.1 but 
Sections 14 and 15 have been added to cover use of software over a computer network and provide for 
limited attribution for the Original Developer. In addition, Exhibit A has been modified to be 
consistent with Exhibit B.

Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY 
KIND, either express or implied. See the License for the specific language governing rights and 
limitations under the License.

The Original Code is SocialCalc JavaScript SpreadsheetControl.

The Original Developer is the Initial Developer.

The Initial Developer of the Original Code is Socialtext, Inc. All portions of the code written by 
Socialtext, Inc., are Copyright (c) Socialtext, Inc. All Rights Reserved.

Contributor: Dan Bricklin.


EXHIBIT B. Attribution Information

When the SpreadsheetControl is producing and/or controlling the display the Graphic Image must be
displayed on the screen visible to the user in a manner comparable to that in the 
Original Code. The Attribution Phrase must be displayed as a "tooltip" or "hover-text" for
that image. The image must be linked to the Attribution URL so as to access that page
when clicked. If the user interface includes a prominent "about" display which includes
factual prominent attribution in a form similar to that in the "about" display included
with the Original Code, including Socialtext copyright notices and URLs, then the image
need not be linked to the Attribution URL but the "tool-tip" is still required.

Attribution Copyright Notice:

 Copyright (C) 2010 Socialtext, Inc.
 All Rights Reserved.

Attribution Phrase (not exceeding 10 words): SocialCalc

Attribution URL: http://www.socialcalc.org/

Graphic Image: The contents of the sc-logo.gif file in the Original Code or
a suitable replacement from http://www.socialcalc.org/licenses specified as
being for SocialCalc.

Display of Attribution Information is required in Larger Works which are defined 
in the CPAL as a work which combines Covered Code or portions thereof with code 
not governed by the terms of the CPAL.

*/

// Mutable progressive-init bridges for ambient nested namespaces.
(SocialCalc as unknown as { OtherSaveParts: { [key: string]: unknown } }).OtherSaveParts = {} as {
  [key: string]: unknown;
};
const SpreadsheetControlSC = SocialCalc as any;

//
// Some of the other files in the SocialCalc package are licensed under
// different licenses. Please note the licenses of the modules you use.
//
// Code History:
//
// Initially coded by Dan Bricklin of Software Garden, Inc., for Socialtext, Inc.
// Unless otherwise specified, referring to "SocialCalc" in comments refers to this
// JavaScript version of the code, not the SocialCalc Perl code.
//

/*

See the comments in the main SocialCalc code module file of the SocialCalc package.

*/

// Module-load guards removed — in the concatenated UMD bundle, SocialCalc
// and SocialCalc.TableEditor are always defined by the time this file
// runs.

// *************************************
//
// SpreadsheetControl class:
//
// *************************************

// Global constants:

SpreadsheetControlSC.CurrentSpreadsheetControlObject = null; // right now there can only be one active at a time

// Constructor:

SpreadsheetControlSC.SpreadsheetControl = function (idPrefix: any) {
  var scc = SocialCalc.Constants;

  // Properties:

  this.parentNode = null;
  this.spreadsheetDiv = null;
  this.requestedHeight = 0;
  this.requestedWidth = 0;
  this.requestedSpaceBelow = 0;
  this.height = 0;
  this.width = 0;
  this.viewheight = 0; // calculated amount for views below toolbar, etc.

  // Tab definitions: An array where each tab is an object of the form:
  //
  //    name: "name",
  //    text: "text-on-tab",
  //    html: "html-to-create div",
  //       replacements:
  //         "%s.": "SocialCalc", "%id.": spreadsheet.idPrefix, "%tbt.": spreadsheet.toolbartext
  //         Other replacements from spreadsheet.tabreplacements:
  //            replacementname: {regex: regular-expression-to-match-with-g, replacement: string}
  //    view: "viewname", // view to show when selected; "sheet" or missing/null is spreadsheet
  //    oncreate: function(spreadsheet, tab-name), // called when first created to initialize
  //    onclick: function(spreadsheet, tab-name), missing/null is sheet default
  //    onclickFocus: text, // spreadsheet.idPrefix+text is given the focus if present instead of normal KeyboardFocus
  //       or if text isn't a string, that value (e.g., true) is used for SocialCalc.CmdGotFocus
  //    onunclick: function(spreadsheet, tab-name), missing/null is sheet default

  this.tabs = [];
  this.tabnums = {}; // when adding tabs, add tab-name: array-index to this object
  this.tabreplacements = {}; // see use above
  this.currentTab = -1; // currently selected tab index in this.tabs or -1 (maintained by SocialCalc.SetTab)

  // View definitions: An object where each view is an object of the form:
  //
  //    name: "name", // localized when first set using SocialCalc.LocalizeString
  //    element: node-in-the-dom, // filled in when initialized
  //    replacements: {}, // see below
  //    html: "html-to-create div",
  //       replacements:
  //         "%s.": "SocialCalc", "%id.": spreadsheet.idPrefix, "%tbt.": spreadsheet.toolbartext, "%img.": spreadsheet.imagePrefix,
  //         SocialCalc.LocalizeSubstring replacements ("%loc!string!" and "%ssc!constant-name!")
  //         Other replacements from viewobject.replacements:
  //            replacementname: {regex: regular-expression-to-match-with-g, replacement: string}
  //    divStyle: attributes for sheet div (SocialCalc.setStyles format)
  //    oncreate: function(spreadsheet, viewobject), // called when first created to initialize
  //    needsresize: true/false/null, // if true, do resize calc after displaying
  //    onresize: function(spreadsheet, viewobject), // called if needs resize
  //    values: {} // optional values to share with onclick handlers, etc.
  //
  // There is always a "sheet" view.

  this.views = {}; // {viewname: view-object, ...}

  // Dynamic properties (sheet/context/editor assigned below):

  this.spreadsheetDiv = null;
  this.editorDiv = null;

  this.sortrange = ""; // remembered range for sort tab

  this.moverange = ""; // remembered range from movefrom used by movepaste/moveinsert

  // Constants:

  this.idPrefix = idPrefix || "SocialCalc-"; // prefix added to element ids used here, should end in "-"
  this.multipartBoundary = "SocialCalcSpreadsheetControlSave"; // boundary used by SpreadsheetControlCreateSpreadsheetSave
  this.imagePrefix = scc.defaultImagePrefix; // prefix added to img src

  this.toolbarbackground = scc.SCToolbarbackground;
  this.tabbackground = scc.SCTabbackground; // "background-color:#CCC;";
  this.tabselectedCSS = scc.SCTabselectedCSS;
  this.tabplainCSS = scc.SCTabplainCSS;
  this.toolbartext = scc.SCToolbartext;

  this.formulabarheight = scc.SCFormulabarheight; // in pixels, will contain a text input box

  this.statuslineheight = scc.SCStatuslineheight; // in pixels
  this.statuslineCSS = scc.SCStatuslineCSS;

  // Callbacks:

  this.ExportCallback = null; // a function called for Clipboard Export button: this.ExportCallback(spreadsheet_control_object)

  // Initialization Code:

  // eddy Initialization {
  if (typeof SocialCalc.debug_log === "undefined") SocialCalc.debug_log = [];
  // }

  this.sheet = new SocialCalc.Sheet();
  this.context = new SocialCalc.RenderContext(this.sheet);
  this.context.showGrid = true;
  this.context.showRCHeaders = true;
  this.editor = new SocialCalc.TableEditor(this.context);
  this.editor.StatusCallback.statusline = {
    func: SocialCalc.SpreadsheetControlStatuslineCallback,
    params: {
      statuslineid: this.idPrefix + "statusline",
      recalcid1: this.idPrefix + "divider_recalc",
      recalcid2: this.idPrefix + "button_recalc",
      protectid: this.idPrefix + "button_protectsheet",
    },
  };

  SpreadsheetControlSC.CurrentSpreadsheetControlObject = this; // remember this for rendezvousing on events

  this.editor.MoveECellCallback.movefrom = /** @param {any} editor */ function (editor: any) {
    var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
    spreadsheet.context.cursorsuffix = "";
    if (editor.range2.hasrange && !editor.cellhandles.noCursorSuffix) {
      if (
        editor.ecell.row == editor.range2.top &&
        (editor.ecell.col < editor.range2.left || editor.ecell.col > editor.range2.right + 1)
      ) {
        spreadsheet.context.cursorsuffix = "insertleft";
      }
      if (
        editor.ecell.col == editor.range2.left &&
        (editor.ecell.row < editor.range2.top || editor.ecell.row > editor.range2.bottom + 1)
      ) {
        spreadsheet.context.cursorsuffix = "insertup";
      }
    }
  };

  // formula bar buttons

  this.formulabuttons = {
    formulafunctions: {
      image: "insertformula.png",
      tooltip: "Functions", // tooltips are localized when set below
      command: SpreadsheetControlSC.SpreadsheetControl.DoFunctionList,
    },
    multilineinput: {
      image: "listbox.png",
      tooltip: "Multi-line Input Box",
      command: SpreadsheetControlSC.SpreadsheetControl.DoMultiline,
    },
    link: {
      image: "inserthyperlink.png",
      tooltip: "Link Input Box",
      command: SpreadsheetControlSC.SpreadsheetControl.DoLink,
    },
    sum: {
      image: "autosum.png",
      tooltip: "Auto Sum",
      command: SpreadsheetControlSC.SpreadsheetControl.DoSum,
    },
  };

  // find buttons
  this.findbuttons = {
    last: {
      image: "upsearch.png",
      tooltip: "Find Previous",
      command: SpreadsheetControlSC.SpreadsheetControl.SearchUp,
    },
    next: {
      image: "downsearch.png",
      tooltip: "Find Next",
      command: SpreadsheetControlSC.SpreadsheetControl.SearchDown,
    },
  };

  // Default tabs:

  // Edit

  this.tabnums.edit = this.tabs.length;
  this.tabs.push({
    name: "edit",
    text: "Edit",
    html:
      ' <div id="%id.edittools" style="padding:10px 0px 0px 0px;">' +
      '&nbsp;<img id="%id.button_undo" src="%img.undo.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_redo" src="%img.redo.png" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_copy" src="%img.copy.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_cut" src="%img.cut.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_paste" src="%img.paste.png" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_delete" src="%img.delete.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_pasteformats" src="%img.formatpaintbrush.png" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      ' <span id="%id.locktools"><img id="%id.button_lock" src="%img.lock.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_unlock" src="%img.unlock.png" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp;</span> ' +
      '<img id="%id.button_filldown" src="%img.filldown.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_fillright" src="%img.fillright.png" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_movefrom" src="%img.movefromoff.gif" style="vertical-align:bottom;">' +
      ' <img id="%id.button_movepaste" src="%img.movepasteoff.gif" style="vertical-align:bottom;">' +
      ' <img id="%id.button_moveinsert" src="%img.moveinsertoff.gif" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_alignleft" src="%img.alignleft.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_aligncenter" src="%img.aligncenter.png" style="vertical-align:bottom;">' +
      ' <img id="%id.button_alignright" src="%img.alignright.png" style="vertical-align:bottom;">' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_borderon" src="%img.borderson.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_borderoff" src="%img.bordersoff.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_swapcolors" src="%img.swapcolors.png" style="vertical-align:bottom;"> ' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_merge" src="%img.mergecells.png" style="vertical-align:bottom;"> ' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_insertrow" src="%img.insertrows.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_insertcol" src="%img.insertcolumns.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_deleterow" src="%img.deleterows.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_deletecol" src="%img.deletecolumns.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_hiderow" src="%img.hiderow.png" style="vertical-align:bottom;"> ' +
      ' <img id="%id.button_hidecol" src="%img.hidecol.png" style="vertical-align:bottom;"> ' +
      ' &nbsp;<img id="%id.divider_recalc" src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_recalc" src="%img.recalc.png" style="vertical-align:bottom;"> ' +
      ' &nbsp;<img src="%img.divider1.png" style="vertical-align:bottom;">&nbsp; ' +
      '<img id="%id.button_protectsheet" src="%img.lock.png" style="vertical-align:bottom;"> ' +
      " </div>",
    oncreate: null, //function(spreadsheet: any, viewobject: any) {SocialCalc.DoCmd(null, "fill-rowcolstuff");},
    onclick: null,
  });

  // Print

  this.tabnums.print = this.tabs.length;
  this.tabs.push({
    name: "print",
    text: "Print",
    html:
      '<div id="%id.printtools" style="display:none;padding:10px 0px 0px 0px;">' +
      '<label>%loc!Print area!: <input id="%id.print-area" type="text" size="16" placeholder="A1:D20"></label>' +
      "&nbsp;&nbsp;" +
      '<label>%loc!Repeat rows!: <input id="%id.print-repeatrows" type="text" size="6" placeholder="1:2"></label>' +
      "&nbsp;&nbsp;" +
      '<label>%loc!Repeat cols!: <input id="%id.print-repeatcols" type="text" size="6" placeholder="A:B"></label>' +
      "&nbsp;&nbsp;" +
      '<label>%loc!Orientation!: <select id="%id.print-orientation">' +
      '<option value="portrait">%loc!Portrait!</option>' +
      '<option value="landscape">%loc!Landscape!</option>' +
      "</select></label>" +
      "&nbsp;&nbsp;" +
      '<label>%loc!Scale!: <input id="%id.print-scale" type="number" min="10" max="400" step="1" size="4" value="100">%</label>' +
      "&nbsp;&nbsp;" +
      '<input id="%id.print-apply" type="button" value="%loc!Apply!" onclick="SocialCalc.ApplyPrintSetup();return false;">' +
      '<input id="%id.print-now" type="button" value="%loc!Print!" onclick="SocialCalc.TriggerPrint();return false;">' +
      "</div>",
    onclick: /** @param {any} s @param {any} _t */ function (s: any, _t: any) {
      SocialCalc.LoadPrintSetupFields(s);
    },
    onclickFocus: true,
  });

  // Settings (Format)

  this.tabnums.settings = this.tabs.length;
  this.tabs.push({
    name: "settings",
    text: "Format",
    html:
      '<div id="%id.settingstools" style="display:none;">' +
      ' <div id="%id.sheetsettingstoolbar" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr><td>' +
      '   <div style="%tbt.">%loc!SHEET SETTINGS!:</div>' +
      "   </td></tr><tr><td>" +
      '   <input id="%id.settings-savesheet" type="button" value="%loc!Save!" onclick="SocialCalc.SettingsControlSave(\'sheet\');">' +
      '   <input type="button" value="%loc!Cancel!" onclick="SocialCalc.SettingsControlSave(\'cancel\');">' +
      '   <input type="button" value="%loc!Show Cell Settings!" onclick="SocialCalc.SpreadsheetControlSettingsSwitch(\'cell\');return false;">' +
      "   </td></tr></table>" +
      " </div>" +
      ' <div id="%id.cellsettingstoolbar" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr><td>' +
      '   <div style="%tbt.">%loc!CELL SETTINGS!: <span id="%id.settingsecell">&nbsp;</span></div>' +
      "   </td></tr><tr><td>" +
      '  <input id="%id.settings-savecell" type="button" value="%loc!Save!" onclick="SocialCalc.SettingsControlSave(\'cell\');">' +
      '  <input type="button" value="%loc!Cancel!" onclick="SocialCalc.SettingsControlSave(\'cancel\');">' +
      '  <input type="button" value="%loc!Show Sheet Settings!" onclick="SocialCalc.SpreadsheetControlSettingsSwitch(\'sheet\');return false;">' +
      "  </td></tr></table>" +
      " </div>" +
      "</div>",
    view: "settings",
    onclick: /** @param {any} s @param {any} _t */ function (s: any, _t: any) {
      SpreadsheetControlSC.SettingsControls.idPrefix = s.idPrefix; // used to get color chooser div
      SocialCalc.SettingControlReset();
      var sheetattribs = s.sheet.EncodeSheetAttributes();
      var cellattribs = s.sheet.EncodeCellAttributes(s.editor.ecell.coord);
      SocialCalc.SettingsControlLoadPanel(s.views.settings.values.sheetspanel, sheetattribs);
      SocialCalc.SettingsControlLoadPanel(s.views.settings.values.cellspanel, cellattribs);
      /** @type {any} */ (
        (document as any).getElementById(s.idPrefix + "settingsecell")
      ).innerHTML = s.editor.ecell.coord;
      SocialCalc.SpreadsheetControlSettingsSwitch("cell");
      s.views.settings.element.style.height = s.viewheight + "px";
      s.views.settings.element.firstChild.style.height = s.viewheight + "px";

      var range; // set save message
      if (s.editor.range.hasrange) {
        range =
          SocialCalc.crToCoord(s.editor.range.left, s.editor.range.top) +
          ":" +
          SocialCalc.crToCoord(s.editor.range.right, s.editor.range.bottom);
      } else {
        range = s.editor.ecell.coord;
      }
      /** @type {any} */ (
        (document as any).getElementById(s.idPrefix + "settings-savecell")
      ).value = SocialCalc.LocalizeString("Save to") + ": " + range;
    },
    onclickFocus: true,
  });

  this.views["settings"] = {
    name: "settings",
    values: {},
    oncreate: /** @param {any} s @param {any} viewobj */ function (s: any, viewobj: any) {
      var scc = SocialCalc.Constants;

      viewobj.values.sheetspanel = {
        //            name: "sheet",
        colorchooser: { id: s.idPrefix + "scolorchooser" },
        formatnumber: {
          setting: "numberformat",
          type: "PopupList",
          id: s.idPrefix + "formatnumber",
          initialdata: scc.SCFormatNumberFormats,
        },
        formattext: {
          setting: "textformat",
          type: "PopupList",
          id: s.idPrefix + "formattext",
          initialdata: scc.SCFormatTextFormats,
        },
        fontfamily: {
          setting: "fontfamily",
          type: "PopupList",
          id: s.idPrefix + "fontfamily",
          initialdata: scc.SCFormatFontfamilies,
        },
        fontlook: {
          setting: "fontlook",
          type: "PopupList",
          id: s.idPrefix + "fontlook",
          initialdata: scc.SCFormatFontlook,
        },
        fontsize: {
          setting: "fontsize",
          type: "PopupList",
          id: s.idPrefix + "fontsize",
          initialdata: scc.SCFormatFontsizes,
        },
        textalignhoriz: {
          setting: "textalignhoriz",
          type: "PopupList",
          id: s.idPrefix + "textalignhoriz",
          initialdata: scc.SCFormatTextAlignhoriz,
        },
        numberalignhoriz: {
          setting: "numberalignhoriz",
          type: "PopupList",
          id: s.idPrefix + "numberalignhoriz",
          initialdata: scc.SCFormatNumberAlignhoriz,
        },
        alignvert: {
          setting: "alignvert",
          type: "PopupList",
          id: s.idPrefix + "alignvert",
          initialdata: scc.SCFormatAlignVertical,
        },
        textcolor: { setting: "textcolor", type: "ColorChooser", id: s.idPrefix + "textcolor" },
        bgcolor: { setting: "bgcolor", type: "ColorChooser", id: s.idPrefix + "bgcolor" },
        padtop: {
          setting: "padtop",
          type: "PopupList",
          id: s.idPrefix + "padtop",
          initialdata: scc.SCFormatPadsizes,
        },
        padright: {
          setting: "padright",
          type: "PopupList",
          id: s.idPrefix + "padright",
          initialdata: scc.SCFormatPadsizes,
        },
        padbottom: {
          setting: "padbottom",
          type: "PopupList",
          id: s.idPrefix + "padbottom",
          initialdata: scc.SCFormatPadsizes,
        },
        padleft: {
          setting: "padleft",
          type: "PopupList",
          id: s.idPrefix + "padleft",
          initialdata: scc.SCFormatPadsizes,
        },
        colwidth: {
          setting: "colwidth",
          type: "PopupList",
          id: s.idPrefix + "colwidth",
          initialdata: scc.SCFormatColwidth,
        },
        recalc: {
          setting: "recalc",
          type: "PopupList",
          id: s.idPrefix + "recalc",
          initialdata: scc.SCFormatRecalc,
        },
        protected: {
          setting: "protected",
          type: "PopupList",
          id: s.idPrefix + "protected",
          initialdata: scc.SCFormatProtected,
        },
        usermaxcol: {
          setting: "usermaxcol",
          type: "PopupList",
          id: s.idPrefix + "usermaxcol",
          initialdata: scc.SCFormatUserMaxCol,
        },
        usermaxrow: {
          setting: "usermaxrow",
          type: "PopupList",
          id: s.idPrefix + "usermaxrow",
          initialdata: scc.SCFormatUserMaxRow,
        },
      };
      viewobj.values.cellspanel = {
        name: "cell",
        colorchooser: { id: s.idPrefix + "scolorchooser" },
        cformatnumber: {
          setting: "numberformat",
          type: "PopupList",
          id: s.idPrefix + "cformatnumber",
          initialdata: scc.SCFormatNumberFormats,
        },
        cformattext: {
          setting: "textformat",
          type: "PopupList",
          id: s.idPrefix + "cformattext",
          initialdata: scc.SCFormatTextFormats,
        },
        cfontfamily: {
          setting: "fontfamily",
          type: "PopupList",
          id: s.idPrefix + "cfontfamily",
          initialdata: scc.SCFormatFontfamilies,
        },
        cfontlook: {
          setting: "fontlook",
          type: "PopupList",
          id: s.idPrefix + "cfontlook",
          initialdata: scc.SCFormatFontlook,
        },
        cfontsize: {
          setting: "fontsize",
          type: "PopupList",
          id: s.idPrefix + "cfontsize",
          initialdata: scc.SCFormatFontsizes,
        },
        calignhoriz: {
          setting: "alignhoriz",
          type: "PopupList",
          id: s.idPrefix + "calignhoriz",
          initialdata: scc.SCFormatTextAlignhoriz,
        },
        calignvert: {
          setting: "alignvert",
          type: "PopupList",
          id: s.idPrefix + "calignvert",
          initialdata: scc.SCFormatAlignVertical,
        },
        ctextcolor: { setting: "textcolor", type: "ColorChooser", id: s.idPrefix + "ctextcolor" },
        cbgcolor: { setting: "bgcolor", type: "ColorChooser", id: s.idPrefix + "cbgcolor" },
        cbt: { setting: "bt", type: "BorderSide", id: s.idPrefix + "cbt" },
        cbr: { setting: "br", type: "BorderSide", id: s.idPrefix + "cbr" },
        cbb: { setting: "bb", type: "BorderSide", id: s.idPrefix + "cbb" },
        cbl: { setting: "bl", type: "BorderSide", id: s.idPrefix + "cbl" },
        cpadtop: {
          setting: "padtop",
          type: "PopupList",
          id: s.idPrefix + "cpadtop",
          initialdata: scc.SCFormatPadsizes,
        },
        cpadright: {
          setting: "padright",
          type: "PopupList",
          id: s.idPrefix + "cpadright",
          initialdata: scc.SCFormatPadsizes,
        },
        cpadbottom: {
          setting: "padbottom",
          type: "PopupList",
          id: s.idPrefix + "cpadbottom",
          initialdata: scc.SCFormatPadsizes,
        },
        cpadleft: {
          setting: "padleft",
          type: "PopupList",
          id: s.idPrefix + "cpadleft",
          initialdata: scc.SCFormatPadsizes,
        },
        cunlocked: {
          setting: "unlocked",
          type: "PopupList",
          id: s.idPrefix + "cunlocked",
          initialdata: scc.SCFormatUnlocked,
        },
      };

      SocialCalc.SettingsControlInitializePanel(viewobj.values.sheetspanel);
      SocialCalc.SettingsControlInitializePanel(viewobj.values.cellspanel);
    },
    replacements: {
      itemtitle: {
        regex: /%itemtitle\./g,
        replacement:
          'style="padding:12px 10px 0px 10px;font-weight:bold;text-align:right;vertical-align:top;font-size:small;"',
      },
      sectiontitle: {
        regex: /%sectiontitle\./g,
        replacement:
          'style="padding:16px 10px 0px 0px;font-weight:bold;vertical-align:top;font-size:small;color:#C00;"',
      },
      parttitle: {
        regex: /%parttitle\./g,
        replacement: 'style="font-weight:bold;font-size:x-small;padding:0px 0px 3px 0px;"',
      },
      itembody: {
        regex: /%itembody\./g,
        replacement: 'style="padding:12px 0px 0px 0px;vertical-align:top;font-size:small;"',
      },
      bodypart: {
        regex: /%bodypart\./g,
        replacement: 'style="padding:0px 10px 0px 0px;font-size:small;vertical-align:top;"',
      },
    },
    divStyle: "border:1px solid black;overflow:auto;",
    html:
      '<div id="%id.scolorchooser" style="display:none;position:absolute;z-index:20;"></div>' +
      '<table cellspacing="0" cellpadding="0">' +
      ' <tr><td style="vertical-align:top;">' +
      '<table id="%id.sheetsettingstable" style="display:none;" cellspacing="0" cellpadding="0">' +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Default Format!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Number!</div>" +
      '     <span id="%id.formatnumber"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Text!</div>" +
      '     <span id="%id.formattext"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Default Alignment!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Text Horizontal!</div>" +
      '     <span id="%id.textalignhoriz"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Number Horizontal!</div>" +
      '     <span id="%id.numberalignhoriz"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Vertical!</div>" +
      '     <span id="%id.alignvert"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Default Font!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Family!</div>" +
      '     <span id="%id.fontfamily"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Bold &amp; Italics!</div>" +
      '     <span id="%id.fontlook"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Size!</div>" +
      '     <span id="%id.fontsize"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Color!</div>" +
      '     <div id="%id.textcolor"></div>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Background!</div>" +
      '     <div id="%id.bgcolor"></div>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Default Padding!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Top!</div>" +
      '     <span id="%id.padtop"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Right!</div>" +
      '     <span id="%id.padright"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Bottom!</div>" +
      '     <span id="%id.padbottom"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Left!</div>" +
      '     <span id="%id.padleft"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Default Column Width!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>&nbsp;</div>" +
      '     <span id="%id.colwidth"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Recalculation!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>&nbsp;</div>" +
      '     <span id="%id.recalc"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Protection!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>&nbsp;</div>" +
      '     <span id="%id.protected"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Dimensions!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Columns!</div>" +
      '     <span id="%id.usermaxcol"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Rows!</div>" +
      '     <span id="%id.usermaxrow"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "</table>" +
      '<table id="%id.cellsettingstable" cellspacing="0" cellpadding="0">' +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Format!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Number!</div>" +
      '     <span id="%id.cformatnumber"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Text!</div>" +
      '     <span id="%id.cformattext"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Alignment!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Horizontal!</div>" +
      '     <span id="%id.calignhoriz"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Vertical!</div>" +
      '     <span id="%id.calignvert"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Font!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Family!</div>" +
      '     <span id="%id.cfontfamily"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Bold &amp; Italics!</div>" +
      '     <span id="%id.cfontlook"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Size!</div>" +
      '     <span id="%id.cfontsize"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Color!</div>" +
      '     <div id="%id.ctextcolor"></div>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Background!</div>" +
      '     <div id="%id.cbgcolor"></div>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Borders!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0">' +
      '    <tr><td %bodypart. colspan="3"><div %parttitle.>%loc!Top Border!</div></td>' +
      '     <td %bodypart. colspan="3"><div %parttitle.>%loc!Right Border!</div></td>' +
      '     <td %bodypart. colspan="3"><div %parttitle.>%loc!Bottom Border!</div></td>' +
      '     <td %bodypart. colspan="3"><div %parttitle.>%loc!Left Border!</div></td>' +
      "    </tr><tr>" +
      "    <td %bodypart.>" +
      '     <input id="%id.cbt-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">' +
      "    </td>" +
      "    <td %bodypart.>" +
      '     <div id="%id.cbt-color"></div>' +
      "    </td>" +
      "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>" +
      "    <td %bodypart.>" +
      '     <input id="%id.cbr-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">' +
      "    </td>" +
      "    <td %bodypart.>" +
      '     <div id="%id.cbr-color"></div>' +
      "    </td>" +
      "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>" +
      "    <td %bodypart.>" +
      '     <input id="%id.cbb-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">' +
      "    </td>" +
      "    <td %bodypart.>" +
      '     <div id="%id.cbb-color"></div>' +
      "    </td>" +
      "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>" +
      "    <td %bodypart.>" +
      '     <input id="%id.cbl-onoff-bcb" onclick="SocialCalc.SettingsControlOnchangeBorder(this);" type="checkbox">' +
      "    </td>" +
      "    <td %bodypart.>" +
      '     <div id="%id.cbl-color"></div>' +
      "    </td>" +
      "    <td>&nbsp;&nbsp;&nbsp;&nbsp;</td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Padding!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Top!</div>" +
      '     <span id="%id.cpadtop"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Right!</div>" +
      '     <span id="%id.cpadright"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Bottom!</div>" +
      '     <span id="%id.cpadbottom"></span>' +
      "    </td>" +
      "    <td %bodypart.>" +
      "     <div %parttitle.>%loc!Left!</div>" +
      '     <span id="%id.cpadleft"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "<tr>" +
      " <td %itemtitle.><br>%loc!Protection!:</td>" +
      " <td %itembody.>" +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      "    <td %bodypart.>" +
      "     <div %parttitle.>&nbsp;</div>" +
      '     <span id="%id.cunlocked"></span>' +
      "    </td>" +
      "   </tr></table>" +
      " </td>" +
      "</tr>" +
      "</table>" +
      ' </td><td style="vertical-align:top;padding:12px 0px 0px 12px;">' +
      '  <div style="width:100px;height:100px;overflow:hidden;border:1px solid black;background-color:#EEE;padding:6px;">' +
      '   <table cellspacing="0" cellpadding="0"><tr>' +
      '    <td id="sample-text" style="height:100px;width:100px;"><div>%loc!This is a<br>sample!</div><div>-1234.5</div></td>' +
      "   </tr></table>" +
      "  </div>" +
      " </td></tr></table>" +
      "<br>",
  };

  // Sort

  this.tabnums.sort = this.tabs.length;
  this.tabs.push({
    name: "sort",
    text: "Sort",
    html:
      ' <div id="%id.sorttools" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr>' +
      '   <td style="vertical-align:top;padding-right:4px;width:160px;">' +
      '    <div style="%tbt.">%loc!Set Cells To Sort!</div>' +
      '    <select id="%id.sortlist" size="1" onfocus="%s.CmdGotFocus(this);"><option selected>[select range]</option><option value="all">Sort All</option></select>' +
      '    <input type="button" value="%loc!OK!" onclick="%s.DoCmd(this, \'ok-setsort\');" style="font-size:x-small;">' +
      "   </td>" +
      '   <td style="vertical-align:middle;padding-right:16px;width:100px;text-align:right;">' +
      '    <div style="%tbt.">&nbsp;</div>' +
      '    <input type="button" id="%id.sortbutton" value="%loc!Sort Cells! A1:A1" onclick="%s.DoCmd(this, \'dosort\');" style="visibility:hidden;">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:16px;">' +
      '    <table cellspacing="0" cellpadding="0"><tr>' +
      '     <td style="vertical-align:top;">' +
      '      <div style="%tbt.">%loc!Major Sort!</div>' +
      '      <select id="%id.majorsort" size="1" onfocus="%s.CmdGotFocus(this);"></select>' +
      "     </td><td>" +
      '      <input type="radio" name="majorsort" id="%id.majorsortup" value="up" checked><span style="font-size:x-small;color:#555753;">%loc!Up!</span><br>' +
      '      <input type="radio" name="majorsort" id="%id.majorsortdown" value="down"><span style="font-size:x-small;color:#555753;">%loc!Down!</span>' +
      "     </td>" +
      "    </tr></table>" +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:16px;">' +
      '    <table cellspacing="0" cellpadding="0"><tr>' +
      '     <td style="vertical-align:top;">' +
      '      <div style="%tbt.">%loc!Minor Sort!</div>' +
      '      <select id="%id.minorsort" size="1" onfocus="%s.CmdGotFocus(this);"></select>' +
      "     </td><td>" +
      '      <input type="radio" name="minorsort" id="%id.minorsortup" value="up" checked><span style="font-size:x-small;color:#555753;">%loc!Up!</span><br>' +
      '      <input type="radio" name="minorsort" id="%id.minorsortdown" value="down"><span style="font-size:x-small;color:#555753;">%loc!Down!</span>' +
      "     </td>" +
      "    </tr></table>" +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:16px;">' +
      '    <table cellspacing="0" cellpadding="0"><tr>' +
      '     <td style="vertical-align:top;">' +
      '      <div style="%tbt.">%loc!Last Sort!</div>' +
      '      <select id="%id.lastsort" size="1" onfocus="%s.CmdGotFocus(this);"></select>' +
      "     </td><td>" +
      '      <input type="radio" name="lastsort" id="%id.lastsortup" value="up" checked><span style="font-size:x-small;color:#555753;">%loc!Up!</span><br>' +
      '      <input type="radio" name="lastsort" id="%id.lastsortdown" value="down"><span style="font-size:x-small;color:#555753;">%loc!Down!</span>' +
      "     </td>" +
      "    </tr></table>" +
      "   </td>" +
      "  </tr></table>" +
      " </div>",
    onclick: SocialCalc.SpreadsheetControlSortOnclick,
  });
  this.editor.SettingsCallbacks.sort = {
    save: SocialCalc.SpreadsheetControlSortSave,
    load: SocialCalc.SpreadsheetControlSortLoad,
  };

  // Audit

  this.tabnums.audit = this.tabs.length;
  this.tabs.push({
    name: "audit",
    text: "Audit",
    html:
      '<div id="%id.audittools" style="display:none;">' +
      ' <div style="%tbt.">&nbsp;</div>' +
      "</div>",
    view: "audit",
    onclick: /** @param {any} s @param {any} _t */ function (s: any, _t: any) {
      var SCLoc = SocialCalc.LocalizeString;
      var i, j;
      var str =
        '<table cellspacing="0" cellpadding="0" style="margin-bottom:10px;"><tr><td style="font-size:small;padding:6px;"><b>' +
        SCLoc("Audit Trail This Session") +
        ":</b><br><br>";
      var stack = s.sheet.changes.stack;
      var tos = s.sheet.changes.tos;
      for (i = 0; i < stack.length; i++) {
        if (i == tos + 1)
          str +=
            '<br></td></tr><tr><td style="font-size:small;background-color:#EEE;padding:6px;">' +
            SCLoc("UNDONE STEPS") +
            ":<br>";
        for (j = 0; j < stack[i].command.length; j++) {
          str += SocialCalc.special_chars(stack[i].command[j]) + "<br>";
        }
      }
      // --------------------------------------------
      // eddy log {

      // --------------------------------------------
      /** @type {any} */
      var ObjToSource: any = /** @param {any} o */ function (o: any) {
        if (typeof o == "string") return o;
        if (!o) return "null";
        if (typeof o == "object") {
          if (!ObjToSource.check) ObjToSource.check = new Array();
          for (var i = 0, k2 = ObjToSource.check.length; i < k2; ++i) {
            if (ObjToSource.check[i] == o) {
              return "{}";
            }
          }
          ObjToSource.check.push(o);
        }
        var k = "",
          na = typeof o.length == "undefined" ? 1 : 0,
          str = "";
        for (var p in o) {
          if (na) k = "'" + p + "':";
          if (typeof o[p] == "string") str += k + "'" + o[p] + "',";
          else if (typeof o[p] == "object") str += k + ObjToSource(o[p]) + ",";
          else str += k + o[p] + ",";
        }
        if (typeof o == "object") ObjToSource.check.pop();
        if (na) return "{" + str.slice(0, -1) + "}";
        else return "[" + str.slice(0, -1) + "]";
      };

      // --------------------------------------------

      if (typeof SocialCalc.debug_log != "undefined") {
        for (const item of SocialCalc.debug_log) {
          str += ObjToSource(item) + "<br>";
        }
      }
      // }
      // --------------------------------------------

      s.views.audit.element.innerHTML = str + "</td></tr></table>";
      SocialCalc.CmdGotFocus(true);
    },
    onclickFocus: true,
  });

  this.views["audit"] = {
    name: "audit",
    divStyle: "border:1px solid black;overflow:auto;",
    html: "Audit Trail",
  };

  // Comment

  this.tabnums.comment = this.tabs.length;
  this.tabs.push({
    name: "comment",
    text: "Comment",
    html:
      '<div id="%id.commenttools" style="display:none;">' +
      '<table cellspacing="0" cellpadding="0"><tr><td>' +
      '<textarea id="%id.commenttext" style="font-size:small;height:32px;width:600px;overflow:auto;" onfocus="%s.CmdGotFocus(this);"></textarea>' +
      '</td><td style="vertical-align:top;">' +
      '&nbsp;<input type="button" value="%loc!Save!" onclick="%s.SpreadsheetControlCommentSet();" style="font-size:x-small;">' +
      "</td></tr></table>" +
      "</div>",
    view: "sheet",
    onclick: SocialCalc.SpreadsheetControlCommentOnclick,
    onunclick: SocialCalc.SpreadsheetControlCommentOnunclick,
  });

  // Names

  this.tabnums.names = this.tabs.length;
  this.tabs.push({
    name: "names",
    text: "Names",
    html:
      '<div id="%id.namestools" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr>' +
      '   <td style="vertical-align:top;padding-right:24px;">' +
      '    <div style="%tbt.">%loc!Existing Names!</div>' +
      '    <select id="%id.nameslist" size="1" onchange="%s.SpreadsheetControlNamesChangedName();" onfocus="%s.CmdGotFocus(this);"><option selected>[New]</option></select>' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">%loc!Name!</div>' +
      '    <input type="text" id="%id.namesname" style="font-size:x-small;width:75px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">%loc!Description!</div>' +
      '    <input type="text" id="%id.namesdesc" style="font-size:x-small;width:150px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">%loc!Value!</div>' +
      '    <input type="text" id="%id.namesvalue" width="16" style="font-size:x-small;width:100px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;width:100px;">' +
      '    <div style="%tbt.">%loc!Set Value To!</div>' +
      '    <input type="button" id="%id.namesrangeproposal" value="A1" onclick="%s.SpreadsheetControlNamesSetValue();" style="font-size:x-small;">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">&nbsp;</div>' +
      '    <input type="button" value="%loc!Save!" onclick="%s.SpreadsheetControlNamesSave();" style="font-size:x-small;">' +
      '    <input type="button" value="%loc!Delete!" onclick="%s.SpreadsheetControlNamesDelete()" style="font-size:x-small;">' +
      "   </td>" +
      "  </tr></table>" +
      "</div>",
    view: "sheet",
    onclick: SocialCalc.SpreadsheetControlNamesOnclick,
    onunclick: SocialCalc.SpreadsheetControlNamesOnunclick,
  });

  // Conditional Formatting

  this.tabnums.condfmt = this.tabs.length;
  this.tabs.push({
    name: "condfmt",
    text: "Conditional Formatting",
    html:
      '<div id="%id.condfmttools" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr>' +
      '   <td style="vertical-align:top;padding-right:16px;">' +
      '    <div style="%tbt.">%loc!Existing Rules!</div>' +
      '    <select id="%id.condfmtlist" size="6" style="width:260px;" onchange="%s.SpreadsheetControlCondFmtChangedRule();" onfocus="%s.CmdGotFocus(this);"><option selected value="">[New Rule]</option></select>' +
      '    <br><input type="button" value="%loc!Move Up!" onclick="%s.SpreadsheetControlCondFmtMove(\'up\');" style="font-size:x-small;">' +
      '    <input type="button" value="%loc!Move Down!" onclick="%s.SpreadsheetControlCondFmtMove(\'down\');" style="font-size:x-small;">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">%loc!Range!</div>' +
      '    <input type="text" id="%id.condfmtrange" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">' +
      '    <div style="%tbt.">%loc!Rule Type!</div>' +
      '    <select id="%id.condfmttype" style="font-size:x-small;width:150px;" onfocus="%s.CmdGotFocus(this);">' +
      '     <option value="cellis">%loc!Cell value is!</option>' +
      '     <option value="textcontains">%loc!Text contains!</option>' +
      '     <option value="textbegins">%loc!Text begins with!</option>' +
      '     <option value="textends">%loc!Text ends with!</option>' +
      '     <option value="blank">%loc!Is blank!</option>' +
      '     <option value="nonblank">%loc!Is not blank!</option>' +
      '     <option value="duplicate">%loc!Duplicate values!</option>' +
      '     <option value="unique">%loc!Unique values!</option>' +
      '     <option value="formula">%loc!Custom formula!</option>' +
      "    </select>" +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">%loc!Comparison!</div>' +
      '    <select id="%id.condfmtop" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">' +
      '     <option value="gt">&gt;</option>' +
      '     <option value="ge">&gt;=</option>' +
      '     <option value="lt">&lt;</option>' +
      '     <option value="le">&lt;=</option>' +
      '     <option value="eq">=</option>' +
      '     <option value="ne">&lt;&gt;</option>' +
      '     <option value="between">%loc!between!</option>' +
      "    </select>" +
      '    <div style="%tbt.">%loc!Value 1 / Text / Formula!</div>' +
      '    <input type="text" id="%id.condfmtvalue1" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">' +
      '    <div style="%tbt.">%loc!Value 2 (between)!</div>' +
      '    <input type="text" id="%id.condfmtvalue2" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">%loc!Text Color!</div>' +
      '    <input type="text" id="%id.condfmtcolor" placeholder="rgb(r,g,b)" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">' +
      '    <div style="%tbt.">%loc!Background!</div>' +
      '    <input type="text" id="%id.condfmtbgcolor" placeholder="rgb(r,g,b)" style="font-size:x-small;width:110px;" onfocus="%s.CmdGotFocus(this);">' +
      '    <div style="%tbt.">%loc!Bold!</div>' +
      '    <select id="%id.condfmtfont" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">' +
      '     <option value="">%loc!Normal!</option>' +
      '     <option value="normal bold * *">%loc!Bold!</option>' +
      "    </select>" +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:6px;">' +
      '    <div style="%tbt.">&nbsp;</div>' +
      '    <input type="checkbox" id="%id.condfmtstop"> %loc!Stop if true!' +
      "    <br>" +
      '    <input type="button" value="%loc!Save!" onclick="%s.SpreadsheetControlCondFmtSave();" style="font-size:x-small;">' +
      '    <input type="button" value="%loc!Delete!" onclick="%s.SpreadsheetControlCondFmtDelete();" style="font-size:x-small;">' +
      "   </td>" +
      "  </tr></table>" +
      "</div>",
    view: "sheet",
    onclick: SocialCalc.SpreadsheetControlCondFmtOnclick,
    onunclick: SocialCalc.SpreadsheetControlCondFmtOnunclick,
  });

  // Pivot tables

  this.tabnums.pivot = this.tabs.length;
  this.tabs.push({
    name: "pivot",
    text: "Pivot",
    html:
      '<div id="%id.pivottools" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr>' +
      '   <td style="vertical-align:top;padding-right:12px;">' +
      '    <div style="%tbt.">%loc!Existing Pivot Tables!</div>' +
      '    <select id="%id.pivotlist" size="1" onchange="%s.SpreadsheetControlPivotChangedSelection();" onfocus="%s.CmdGotFocus(this);"><option selected>[New]</option></select>' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;width:100px;">' +
      '    <div style="%tbt.">%loc!Anchor Cell!</div>' +
      '    <input type="text" id="%id.pivotanchor" style="font-size:x-small;width:60px;" onfocus="%s.CmdGotFocus(this);">' +
      '    <input type="button" id="%id.pivotanchorproposal" value="A1" onclick="%s.SpreadsheetControlPivotSetAnchor();" style="font-size:x-small;">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;width:110px;">' +
      '    <div style="%tbt.">%loc!Source Range!</div>' +
      '    <input type="text" id="%id.pivotsource" style="font-size:x-small;width:70px;" onfocus="%s.CmdGotFocus(this);">' +
      '    <input type="button" id="%id.pivotsourceproposal" value="A1" onclick="%s.SpreadsheetControlPivotSetSource();" style="font-size:x-small;">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;">' +
      '    <div style="%tbt.">%loc!Row Fields (comma-sep)!</div>' +
      '    <input type="text" id="%id.pivotrowfields" style="font-size:x-small;width:100px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;">' +
      '    <div style="%tbt.">%loc!Column Fields (comma-sep)!</div>' +
      '    <input type="text" id="%id.pivotcolfields" style="font-size:x-small;width:100px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      "  </tr><tr>" +
      '   <td style="vertical-align:top;padding-right:12px;padding-top:6px;">' +
      '    <div style="%tbt.">%loc!Value Field!</div>' +
      '    <input type="text" id="%id.pivotvaluefield" style="font-size:x-small;width:90px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;padding-top:6px;">' +
      '    <div style="%tbt.">%loc!Aggregation!</div>' +
      '    <select id="%id.pivotaggregation" size="1" onfocus="%s.CmdGotFocus(this);">' +
      '     <option value="sum" selected>%loc!Sum!</option>' +
      '     <option value="count">%loc!Count!</option>' +
      '     <option value="counta">%loc!CountA!</option>' +
      '     <option value="average">%loc!Average!</option>' +
      '     <option value="min">%loc!Min!</option>' +
      '     <option value="max">%loc!Max!</option>' +
      "    </select>" +
      "   </td>" +
      '   <td style="vertical-align:top;padding-right:12px;padding-top:6px;">' +
      '    <div style="%tbt.">%loc!Filter (field=v1,v2)!</div>' +
      '    <input type="text" id="%id.pivotfilter" style="font-size:x-small;width:130px;" onfocus="%s.CmdGotFocus(this);">' +
      "   </td>" +
      '   <td style="vertical-align:top;padding-top:6px;">' +
      '    <div style="%tbt.">&nbsp;</div>' +
      '    <label style="font-size:x-small;"><input type="checkbox" id="%id.pivotsubtotals">%loc!Subtotals!</label>&nbsp;' +
      '    <label style="font-size:x-small;"><input type="checkbox" id="%id.pivotrowtotals">%loc!Row totals!</label>&nbsp;' +
      '    <label style="font-size:x-small;"><input type="checkbox" id="%id.pivotcoltotals">%loc!Grand total!</label>' +
      "   </td>" +
      "  </tr><tr>" +
      '   <td colspan="6" style="vertical-align:top;padding-top:6px;">' +
      '    <input type="button" value="%loc!Create/Update!" onclick="%s.SpreadsheetControlPivotSave();" style="font-size:x-small;">' +
      '    <input type="button" value="%loc!Refresh!" onclick="%s.SpreadsheetControlPivotRefresh();" style="font-size:x-small;">' +
      '    <input type="button" value="%loc!Delete!" onclick="%s.SpreadsheetControlPivotDelete();" style="font-size:x-small;">' +
      "   </td>" +
      "  </tr></table>" +
      "</div>",
    view: "sheet",
    onclick: SocialCalc.SpreadsheetControlPivotOnclick,
    onunclick: SocialCalc.SpreadsheetControlPivotOnunclick,
  });

  // Clipboard

  this.tabnums.clipboard = this.tabs.length;
  this.tabs.push({
    name: "clipboard",
    text: "Clipboard",
    html:
      '<div id="%id.clipboardtools" style="display:none;">' +
      '  <table cellspacing="0" cellpadding="0"><tr>' +
      '   <td style="vertical-align:top;padding-right:24px;">' +
      '    <div style="%tbt.">' +
      "     &nbsp;" +
      "    </div>" +
      "   </td>" +
      "  </tr></table>" +
      "</div>",
    view: "clipboard",
    onclick: SocialCalc.SpreadsheetControlClipboardOnclick,
    onclickFocus: "clipboardtext",
  });

  this.views["clipboard"] = {
    name: "clipboard",
    divStyle: "overflow:auto;",
    html:
      ' <div style="font-size:x-small;padding:5px 0px 10px 0px;">' +
      "  <b>%loc!Display Clipboard in!:</b>" +
      '  <input type="radio" id="%id.clipboardformat-tab" name="%id.clipboardformat" checked onclick="%s.SpreadsheetControlClipboardFormat(\'tab\');"> %loc!Tab-delimited format! &nbsp;' +
      '  <input type="radio" id="%id.clipboardformat-csv" name="%id.clipboardformat" onclick="%s.SpreadsheetControlClipboardFormat(\'csv\');"> %loc!CSV format! &nbsp;' +
      '  <input type="radio" id="%id.clipboardformat-scsave" name="%id.clipboardformat" onclick="%s.SpreadsheetControlClipboardFormat(\'scsave\');"> %loc!SocialCalc-save format!' +
      " </div>" +
      ' <input type="button" value="%loc!Load SocialCalc Clipboard With This!" style="font-size:x-small;" onclick="%s.SpreadsheetControlClipboardLoad();">&nbsp; ' +
      ' <input type="button" value="%loc!Clear SocialCalc Clipboard!" style="font-size:x-small;" onclick="%s.SpreadsheetControlClipboardClear();">&nbsp; ' +
      " <br>" +
      ' <textarea id="%id.clipboardtext" style="font-size:small;height:350px;width:800px;overflow:auto;" onfocus="%s.CmdGotFocus(this);"></textarea>',
  };

  return;
};

// Methods:

SpreadsheetControlSC.SpreadsheetControl.prototype.InitializeSpreadsheetControl =
  /** @param {any} node @param {number} [height] @param {number} [width] @param {number} [spacebelow] */
  function (node: any, height: any, width: any, spacebelow: any) {
    return SocialCalc.InitializeSpreadsheetControl(this, node, height, width, spacebelow);
  };
SpreadsheetControlSC.SpreadsheetControl.prototype.DoOnResize = function () {
  return SocialCalc.DoOnResize(this);
};
SpreadsheetControlSC.SpreadsheetControl.prototype.SizeSSDiv = function () {
  return SocialCalc.SizeSSDiv(this);
};
SpreadsheetControlSC.SpreadsheetControl.prototype.ExecuteCommand =
  /** @param {string} combostr @param {string} [sstr] */
  function (combostr: any, sstr: any) {
    return SocialCalc.SpreadsheetControlExecuteCommand(this, combostr, sstr);
  };
SpreadsheetControlSC.SpreadsheetControl.prototype.CreateSheetHTML = function () {
  return SocialCalc.SpreadsheetControlCreateSheetHTML(this);
};
SpreadsheetControlSC.SpreadsheetControl.prototype.CreateSpreadsheetSave =
  /** @param {{[k: string]: string}} [otherparts] */
  function (otherparts: any) {
    return SocialCalc.SpreadsheetControlCreateSpreadsheetSave(this, otherparts);
  };
SpreadsheetControlSC.SpreadsheetControl.prototype.DecodeSpreadsheetSave =
  /** @param {string} str */
  function (str: any) {
    return SocialCalc.SpreadsheetControlDecodeSpreadsheetSave(this, str);
  };
SpreadsheetControlSC.SpreadsheetControl.prototype.CreateCellHTML =
  /** @param {string} coord */
  function (coord: any) {
    return SocialCalc.SpreadsheetControlCreateCellHTML(this, coord);
  };
SpreadsheetControlSC.SpreadsheetControl.prototype.CreateCellHTMLSave =
  /** @param {string} [range] */
  function (range: any) {
    return SocialCalc.SpreadsheetControlCreateCellHTMLSave(this, range);
  };

// Sheet Methods to make things a little easier:

SpreadsheetControlSC.SpreadsheetControl.prototype.ParseSheetSave =
  /** @param {string} str */
  function (str: any) {
    return this.sheet.ParseSheetSave(str);
  };
SpreadsheetControlSC.SpreadsheetControl.prototype.CreateSheetSave = function () {
  return this.sheet.CreateSheetSave();
};

// Functions:

//
// InitializeSpreadsheetControl(spreadsheet, node, height, width, spacebelow)
//
// Creates the control elements and makes them the child of node (string or element).
// If present, height and width specify size.
// If either is 0 or null (missing), the maximum that fits on the screen
// (taking spacebelow into account) is used.
//
// Displays the tabs and creates the views (other than "sheet").
// The first tab is set as selected, but onclick is not invoked.
//
// You should do a redisplay or recalc (which redisplays) after running this.
//

/**
 * @param {any} spreadsheet
 * @param {any} node
 * @param {number} [height]
 * @param {number} [width]
 * @param {number} [spacebelow]
 */
SpreadsheetControlSC.InitializeSpreadsheetControl = function (
  spreadsheet: any,
  node: any,
  height: any,
  width: any,
  spacebelow: any,
) {
  var scc = SocialCalc.Constants;
  var SCLoc = SocialCalc.LocalizeString;
  var SCLocSS = SocialCalc.LocalizeSubstrings;

  var html, child, i, vname, v, style, button, bele;
  var tabs = spreadsheet.tabs;
  var views: any = spreadsheet.views;

  spreadsheet.requestedHeight = height;
  spreadsheet.requestedWidth = width;
  spreadsheet.requestedSpaceBelow = spacebelow;

  if (typeof node == "string") node = /** @type {any} */ ((document as any).getElementById(node));

  if (node == null) {
    alert("SocialCalc.SpreadsheetControl not given parent node.");
    return;
  }

  spreadsheet.parentNode = node;

  // create node to hold spreadsheet control

  spreadsheet.spreadsheetDiv = document.createElement("div");

  spreadsheet.SizeSSDiv(); // calculate and fill in the size values

  for (child = node.firstChild; child != null; child = node.firstChild) {
    node.removeChild(child);
  }

  // create the tabbed UI at the top

  html = "<div>";
  html +=
    '<div style="' +
    spreadsheet.tabbackground +
    '">' +
    '<table cellpadding="0" cellspacing="0"><tr>';

  for (i = 0; i < tabs.length; i++) {
    html +=
      '  <td id="%id.' +
      tabs[i].name +
      'tab" style="' +
      (i == 0 ? spreadsheet.tabselectedCSS : spreadsheet.tabplainCSS) +
      '" onclick="%s.SetTab(this);">' +
      SCLoc(tabs[i].text) +
      "</td>";
  }

  html += " </tr></table></div>";
  html += '<div style="' + spreadsheet.toolbarbackground + 'padding:12px 10px 10px 4px;">';

  for (i = 0; i < tabs.length; i++) {
    html += tabs[i].html;
  }

  html += "</div>";
  html += "</div>";

  spreadsheet.currentTab = 0; // this is where we started

  for (style in spreadsheet.tabreplacements) {
    html = html.replace(
      spreadsheet.tabreplacements[style].regex,
      spreadsheet.tabreplacements[style].replacement,
    );
  }
  html = html.replace(/%s\./g, "SocialCalc.");
  html = html.replace(/%id\./g, spreadsheet.idPrefix);
  html = html.replace(/%tbt\./g, spreadsheet.toolbartext);
  html = html.replace(/%img\./g, spreadsheet.imagePrefix);

  html = SCLocSS(html); // localize with %loc!string! and %scc!constant!

  spreadsheet.spreadsheetDiv.innerHTML = html;

  node.appendChild(spreadsheet.spreadsheetDiv);

  // Initialize SocialCalc buttons

  spreadsheet.Buttons = {
    button_undo: { tooltip: "Undo", command: "undo" },
    button_redo: { tooltip: "Redo", command: "redo" },
    button_copy: { tooltip: "Copy", command: "copy" },
    button_cut: { tooltip: "Cut", command: "cut" },
    button_paste: { tooltip: "Paste", command: "paste" },
    button_pasteformats: { tooltip: "Paste Formats", command: "pasteformats" },
    button_lock: { tooltip: "Lock Cell", command: "lock" },
    button_unlock: { tooltip: "Unlock Cell", command: "unlock" },
    button_delete: { tooltip: "Delete Cell Contents", command: "delete" },
    button_filldown: { tooltip: "Fill Down", command: "filldown" },
    button_fillright: { tooltip: "Fill Right", command: "fillright" },
    button_movefrom: { tooltip: "Set/Clear Move From", command: "movefrom" },
    button_movepaste: { tooltip: "Move Paste", command: "movepaste" },
    button_moveinsert: { tooltip: "Move Insert", command: "moveinsert" },
    button_alignleft: { tooltip: "Align Left", command: "align-left" },
    button_aligncenter: { tooltip: "Align Center", command: "align-center" },
    button_alignright: { tooltip: "Align Right", command: "align-right" },
    button_borderon: { tooltip: "Borders On", command: "borderon" },
    button_borderoff: { tooltip: "Borders Off", command: "borderoff" },
    button_swapcolors: { tooltip: "Swap Colors", command: "swapcolors" },
    button_merge: { tooltip: "Merge/Unmerge Cells", command: "merge" },
    button_insertrow: { tooltip: "Insert Row Before", command: "insertrow" },
    button_insertcol: { tooltip: "Insert Column Before", command: "insertcol" },
    button_deleterow: { tooltip: "Delete Row", command: "deleterow" },
    button_deletecol: { tooltip: "Delete Column", command: "deletecol" },
    button_hiderow: { tooltip: "Hide Row", command: "hiderow" },
    button_hidecol: { tooltip: "Hide Column", command: "hidecol" },
    button_recalc: { tooltip: "Recalculate", command: "recalc" },
    button_protectsheet: { tooltip: "Protect/Unprotect Sheet", command: "toggleprotectsheet" },
  };

  for (button in spreadsheet.Buttons) {
    bele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + button));
    if (!bele) {
      alert("Button " + (spreadsheet.idPrefix + button) + " missing");
      continue;
    }
    bele.style.border = "1px solid " + scc.ISCButtonBorderNormal;
    bele.title = SCLoc(spreadsheet.Buttons[button].tooltip);
    SocialCalc.ButtonRegister(
      spreadsheet.editor,
      bele,
      {
        normalstyle:
          "border:1px solid " +
          scc.ISCButtonBorderNormal +
          ";background-color:" +
          scc.ISCButtonNormalBackground +
          ";",
        hoverstyle:
          "border:1px solid " +
          scc.ISCButtonBorderHover +
          ";background-color:" +
          scc.ISCButtonHoverBackground +
          ";",
        downstyle:
          "border:1px solid " +
          scc.ISCButtonBorderDown +
          ";background-color:" +
          scc.ISCButtonDownBackground +
          ";",
      },
      { MouseDown: SocialCalc.DoButtonCmd as any, command: spreadsheet.Buttons[button].command },
    );
  }

  // create formula bar

  spreadsheet.formulabarDiv = document.createElement("div");
  spreadsheet.formulabarDiv.className = "socialcalc-formulabar";
  //spreadsheet.formulabarDiv.style.height = spreadsheet.formulabarheight + "px"; // Allow line wrapping
  spreadsheet.formulabarDiv.innerHTML = '<input type="text" size="60" value="">&nbsp;'; //'<textarea rows="4" cols="60" style="z-index:5;background-color:white;position:relative;"></textarea>&nbsp;';
  spreadsheet.spreadsheetDiv.appendChild(spreadsheet.formulabarDiv);
  new SocialCalc.InputBox(spreadsheet.formulabarDiv.firstChild, spreadsheet.editor);

  for (button in spreadsheet.formulabuttons) {
    bele = document.createElement("img");
    bele.id = spreadsheet.idPrefix + button;
    bele.src =
      (spreadsheet.formulabuttons[button].skipImagePrefix ? "" : spreadsheet.imagePrefix) +
      spreadsheet.formulabuttons[button].image;
    bele.style.verticalAlign = "middle";
    bele.style.border = "1px solid #FFF";
    bele.style.marginLeft = "4px";
    bele.title = SCLoc(spreadsheet.formulabuttons[button].tooltip);
    SocialCalc.ButtonRegister(
      spreadsheet.editor,
      bele,
      {
        normalstyle: "border:1px solid #FFF;backgroundColor:#FFF;",
        hoverstyle: "border:1px solid #CCC;backgroundColor:#FFF;",
        downstyle: "border:1px solid #000;backgroundColor:#FFF;",
      },
      {
        MouseDown: spreadsheet.formulabuttons[button].command,
        Disabled: function () {
          return spreadsheet.editor.ECellReadonly();
        },
      },
    );
    spreadsheet.formulabarDiv.appendChild(bele);
  }

  var input = $("<input id='searchbarinput' value='' placeholder='Search sheet…'>");
  input[0].setAttribute("aria-label", SCLoc("Find"));
  var searchBar = $("<span id='searchbar'></span>");
  searchBar.append("<div id='searchstatus'></div>");
  searchBar.append(input);

  // find buttons (right of formula bar)
  for (button in spreadsheet.findbuttons) {
    bele = document.createElement("img");
    bele.id = spreadsheet.idPrefix + button;
    bele.src = spreadsheet.imagePrefix + spreadsheet.findbuttons[button].image;
    bele.style.verticalAlign = "middle";
    bele.style.border = "1px solid #FFF";
    bele.title = SCLoc(spreadsheet.findbuttons[button].tooltip);
    SocialCalc.ButtonRegister(
      spreadsheet.editor,
      bele,
      {
        normalstyle: "border:1px solid #FFF;backgroundColor:#FFF;",
        hoverstyle: "border:1px solid #CCC;backgroundColor:#FFF;",
        downstyle: "border:1px solid #000;backgroundColor:#FFF;",
      },
      {
        MouseDown: spreadsheet.findbuttons[button].command,
        Disabled: function () {
          return false;
        },
      },
    );
    searchBar[0].appendChild(bele);
  }
  input.on("input", function (this: HTMLInputElement) {
    SpreadsheetControlSC.SpreadsheetControl.FindInSheet.call(this);
    if (SocialCalc.UpdateFindReplaceVisibility(spreadsheet, this.value)) {
      SocialCalc.UpdateSpreadsheetChromeLayout(spreadsheet);
    }
  });
  input.on("focus", function () {
    SpreadsheetControlSC.Keyboard.passThru = true;
  });
  input.on("blur", function () {
    setTimeout(function () {
      const nextTarget = document.activeElement;
      SpreadsheetControlSC.Keyboard.passThru =
        !!nextTarget &&
        (spreadsheet.searchBarDiv.contains(nextTarget) ||
          spreadsheet.replaceBarDiv.contains(nextTarget));
    });
  });
  input.keyup(
    /** @param {any} e */ function (e: any) {
      if (e.keyCode == 13) {
        // search down when enter is pressed
        if (e.shiftKey) {
          SpreadsheetControlSC.SpreadsheetControl.SearchUp();
        } else {
          SpreadsheetControlSC.SpreadsheetControl.SearchDown();
        }
      }
    },
  );
  spreadsheet.searchBarDiv = searchBar[0];
  spreadsheet.formulabarDiv.appendChild(spreadsheet.searchBarDiv);

  // Replace panel: literal/regex text input, formulas/whole-sheet toggles,
  // and One/All buttons. Lives beside the existing Find bar and reuses its
  // #searchbarinput as the search-pattern source.
  var replaceInput = $("<input id='replacebarinput' value='' placeholder='Replace with…'>");
  var replaceRegexCheckbox = $("<input type='checkbox' id='replaceregexinput'>");
  var replaceFormulasCheckbox = $("<input type='checkbox' id='replaceformulasinput'>");
  var replaceWholeSheetCheckbox = $("<input type='checkbox' id='replacewholesheetinput'>");
  var replaceBar = $("<span id='replacebar'></span>");
  var replaceLabel = document.createElement("label");
  replaceLabel.htmlFor = "replacebarinput";
  replaceLabel.textContent = SCLoc("Replace with");
  replaceBar[0].appendChild(replaceLabel);
  replaceBar.append(replaceInput);
  replaceBar.append(replaceRegexCheckbox);
  replaceBar.append("<label for='replaceregexinput'>" + SCLoc("Regex") + "</label>");
  replaceBar.append(replaceFormulasCheckbox);
  replaceBar.append("<label for='replaceformulasinput'>" + SCLoc("Include formulas") + "</label>");
  replaceBar.append(replaceWholeSheetCheckbox);
  replaceBar.append("<label for='replacewholesheetinput'>" + SCLoc("Whole sheet") + "</label>");
  var replaceOneButton = document.createElement("button");
  replaceOneButton.id = spreadsheet.idPrefix + "replaceonebutton";
  replaceOneButton.type = "button";
  replaceOneButton.textContent = SCLoc("Replace");
  replaceOneButton.addEventListener("click", SpreadsheetControlSC.SpreadsheetControl.ReplaceOne);
  var replaceAllButton = document.createElement("button");
  replaceAllButton.id = spreadsheet.idPrefix + "replaceallbutton";
  replaceAllButton.type = "button";
  replaceAllButton.textContent = SCLoc("All");
  replaceAllButton.addEventListener("click", SpreadsheetControlSC.SpreadsheetControl.ReplaceAll);
  replaceBar[0].appendChild(replaceOneButton);
  replaceBar[0].appendChild(replaceAllButton);
  const setFindReplacePassThru = function () {
    setTimeout(function () {
      const nextTarget = document.activeElement;
      SpreadsheetControlSC.Keyboard.passThru =
        !!nextTarget &&
        (spreadsheet.searchBarDiv.contains(nextTarget) ||
          spreadsheet.replaceBarDiv.contains(nextTarget));
    });
  };
  replaceInput.on("focus", function () {
    SpreadsheetControlSC.Keyboard.passThru = true;
  });
  replaceInput.on("blur", setFindReplacePassThru);
  const replaceTabStops = [
    replaceInput[0],
    replaceRegexCheckbox[0],
    replaceFormulasCheckbox[0],
    replaceWholeSheetCheckbox[0],
    replaceOneButton,
    replaceAllButton,
  ];
  const moveReplaceFocus = function (event: KeyboardEvent) {
    if (event.key !== "Tab") return;
    const currentIndex = replaceTabStops.indexOf(event.currentTarget as HTMLElement);
    const nextIndex = currentIndex + (event.shiftKey ? -1 : 1);
    if (nextIndex < 0 || nextIndex >= replaceTabStops.length) return;
    event.preventDefault();
    replaceTabStops[nextIndex].focus();
  };
  for (const replaceTabStop of replaceTabStops) {
    replaceTabStop.addEventListener("focus", function () {
      SpreadsheetControlSC.Keyboard.passThru = true;
    });
    replaceTabStop.addEventListener("keydown", moveReplaceFocus);
    replaceTabStop.addEventListener("blur", setFindReplacePassThru);
  }
  spreadsheet.replaceBarDiv = replaceBar[0];
  spreadsheet.formulabarDiv.appendChild(spreadsheet.replaceBarDiv);
  spreadsheet.replaceBarDiv.style.display = "none";

  // initialize tabs that need it

  for (i = 0; i < tabs.length; i++) {
    // execute any tab-specific initialization code
    if (tabs[i].oncreate) {
      tabs[i].oncreate(spreadsheet, tabs[i].name);
    }
  }

  // create sheet view and others

  // InitializeSpreadsheetControl eddy {
  SocialCalc.CalculateSheetNonViewHeight(spreadsheet);
  // } InitializeSpreadsheetControl
  spreadsheet.viewheight = spreadsheet.height - spreadsheet.nonviewheight;
  spreadsheet.editorDiv = spreadsheet.editor.CreateTableEditor(
    spreadsheet.width,
    spreadsheet.viewheight,
  );

  // eddy test add input
  var appViewDiv = document.createElement("div");
  appViewDiv.id = "te_appView";

  appViewDiv.appendChild(spreadsheet.editorDiv);
  spreadsheet.editorDiv = appViewDiv;

  var formDataDiv = document.createElement("div");
  formDataDiv.id = "te_formData";
  //formDataDiv.style.visibility = "hidden";
  formDataDiv.style.display = "none";
  //formDataDiv.style.display = "inline";

  // spreadsheet.spreadsheetDiv.appendChild(formDataDiv);
  spreadsheet.editorDiv.appendChild(formDataDiv);

  // }

  spreadsheet.spreadsheetDiv.appendChild(spreadsheet.editorDiv);

  // form data sheet - all input formulas set values in this sheet as well as the loaded sheet
  spreadsheet.formDataViewer = new SocialCalc.SpreadsheetViewer("te_FormData-"); // should end with -
  spreadsheet.formDataViewer.InitializeSpreadsheetViewer(formDataDiv.id, 180, 0, 200);
  spreadsheet.formDataViewer.editor.ignoreRender = true; // formDataViewer is used for ExecuteSheetCommand only - no need to render
  // end

  for (vname in views) {
    html = views[vname].html;
    for (style in views[vname].replacements) {
      html = html.replace(
        views[vname].replacements[style].regex,
        views[vname].replacements[style].replacement,
      );
    }
    html = html.replace(/%s\./g, "SocialCalc.");
    html = html.replace(/%id\./g, spreadsheet.idPrefix);
    html = html.replace(/%tbt\./g, spreadsheet.toolbartext);
    html = html.replace(/%img\./g, spreadsheet.imagePrefix);
    v = document.createElement("div");
    SocialCalc.setStyles(v, views[vname].divStyle);
    v.style.display = "none";
    v.style.width = spreadsheet.width + "px";
    v.style.height = spreadsheet.viewheight + "px";
    v.id = spreadsheet.idPrefix + views[vname].name + "view";

    html = SCLocSS(html); // localize with %loc!string!, etc.

    v.innerHTML = html;
    spreadsheet.spreadsheetDiv.appendChild(v);
    views[vname].element = v;
    if (views[vname].oncreate) {
      views[vname].oncreate(spreadsheet, views[vname]);
    }
  }

  views.sheet = { name: "sheet", element: spreadsheet.editorDiv };

  // create statusline

  spreadsheet.statuslineDiv = document.createElement("div");
  spreadsheet.statuslineDiv.style.cssText = spreadsheet.statuslineCSS;
  spreadsheet.statuslineDiv.style.height =
    spreadsheet.statuslineheight -
    (spreadsheet.statuslineDiv.style.paddingTop.slice(0, -2) - 0) -
    (spreadsheet.statuslineDiv.style.paddingBottom.slice(0, -2) - 0) +
    "px";
  spreadsheet.statuslineDiv.id = spreadsheet.idPrefix + "statusline";
  spreadsheet.spreadsheetDiv.appendChild(spreadsheet.statuslineDiv);

  // Visually-hidden live regions for screen-reader announcements. "polite" for
  // routine navigation/status changes; "assertive" (with role="alert") for errors.
  // Populated only via textContent from SocialCalc.AnnounceGridStatus so sheet
  // content is never concatenated into markup.

  spreadsheet.ariaStatusDiv = document.createElement("div");
  spreadsheet.ariaStatusDiv.id = spreadsheet.idPrefix + "ariastatus";
  spreadsheet.ariaStatusDiv.className = "sr-only";
  spreadsheet.ariaStatusDiv.setAttribute("aria-live", "polite");
  spreadsheet.ariaStatusDiv.setAttribute("aria-atomic", "true");
  spreadsheet.spreadsheetDiv.appendChild(spreadsheet.ariaStatusDiv);

  spreadsheet.ariaErrorDiv = document.createElement("div");
  spreadsheet.ariaErrorDiv.id = spreadsheet.idPrefix + "ariaerror";
  spreadsheet.ariaErrorDiv.className = "sr-only";
  spreadsheet.ariaErrorDiv.setAttribute("role", "alert");
  spreadsheet.ariaErrorDiv.setAttribute("aria-live", "assertive");
  spreadsheet.ariaErrorDiv.setAttribute("aria-atomic", "true");
  spreadsheet.spreadsheetDiv.appendChild(spreadsheet.ariaErrorDiv);

  spreadsheet.editor.StatusCallback.ariaLive = {
    func: SocialCalc.SpreadsheetControlAriaLiveCallback,
    params: {
      statusid: spreadsheet.idPrefix + "ariastatus",
      errorid: spreadsheet.idPrefix + "ariaerror",
    },
  };

  // set current control object based on mouseover

  spreadsheet.spreadsheetDiv.addEventListener(
    "mousedown",
    function () {
      SocialCalc.SetSpreadsheetControlObject(spreadsheet);
    },
    false,
  );
  spreadsheet.spreadsheetDiv.addEventListener(
    "mouseover",
    function () {
      SocialCalc.SetSpreadsheetControlObject(spreadsheet);
    },
    false,
  );

  // done - refresh screen needed

  return;
};

// eddy CalculateSheetNonViewHeight {
/** @param {any} spreadsheet */
SpreadsheetControlSC.CalculateSheetNonViewHeight = function (spreadsheet: any) {
  var views = spreadsheet.views || {};
  spreadsheet.nonviewheight = spreadsheet.statuslineheight;
  for (var nodeIndex = 0; nodeIndex < spreadsheet.spreadsheetDiv.childNodes.length; nodeIndex++) {
    var childNode = spreadsheet.spreadsheetDiv.childNodes[nodeIndex];
    if (childNode === spreadsheet.statuslineDiv) continue;
    // Visually-hidden aria-live regions take no layout space (see .sr-only in
    // css/socialcalc.css) and must not be counted against the view height.
    if (childNode === spreadsheet.ariaStatusDiv || childNode === spreadsheet.ariaErrorDiv) continue;
    var isView = false;
    for (var viewname in views) {
      if (childNode === views[viewname].element) {
        isView = true;
        break;
      }
    }
    if (!isView) spreadsheet.nonviewheight += childNode.offsetHeight;
  }
};

/**
 * Recompute every sheet view after chrome changes. `force` additionally applies
 * a width-driven resize, which may have changed wrapping without a tab change.
 * @param {SocialCalc.SpreadsheetControl} spreadsheet
 * @param {boolean=} force
 */
SpreadsheetControlSC.UpdateSpreadsheetChromeLayout = function (
  spreadsheet: SocialCalc.SpreadsheetControl,
  force?: boolean,
) {
  var views = spreadsheet.views || {};
  var oldnonviewheight = spreadsheet.nonviewheight;
  SocialCalc.CalculateSheetNonViewHeight(spreadsheet);
  if (!force && oldnonviewheight == spreadsheet.nonviewheight) return false;

  spreadsheet.viewheight = spreadsheet.height - spreadsheet.nonviewheight;
  for (var viewname in views) {
    views[viewname].element.style.width = spreadsheet.width + "px";
    views[viewname].element.style.height = spreadsheet.viewheight + "px";
  }
  if (!SocialCalc._app) {
    spreadsheet.editor.ResizeTableEditor(spreadsheet.width, spreadsheet.viewheight);
  }
  return true;
};

/**
 * Show replacement controls for every nonempty find value, including whitespace.
 * @param {SocialCalc.SpreadsheetControl} spreadsheet
 * @param {string=} value
 */
SpreadsheetControlSC.UpdateFindReplaceVisibility = function (
  spreadsheet: SocialCalc.SpreadsheetControl,
  value?: string,
) {
  var searchInput: HTMLInputElement | null = null;
  if (spreadsheet.searchBarDiv) {
    for (
      var childIndex = 0;
      childIndex < spreadsheet.searchBarDiv.childNodes.length;
      childIndex++
    ) {
      var child = spreadsheet.searchBarDiv.childNodes[childIndex] as HTMLElement;
      if (child.id == "searchbarinput") {
        searchInput = child as HTMLInputElement;
        break;
      }
    }
  }
  if (!searchInput) {
    searchInput = document.getElementById("searchbarinput") as HTMLInputElement | null;
  }
  var searchValue = value === undefined ? (searchInput?.value ?? "") : value;
  var shouldShow = searchValue.length != 0;
  var display = shouldShow ? "" : "none";
  if (spreadsheet.replaceBarDiv.style.display == display) return false;

  spreadsheet.replaceBarDiv.style.display = display;
  return true;
};

// }

//
// outstr = SocialCalc.LocalizeString(str)
//
// SocialCalc function to make localization easier.
// If str is "Text to localize", it returns
// SocialCalc.Constants.s_loc_text_to_localize if
// it exists, or else with just "Text to localize".
// Note that spaces are replaced with "_" and other special
// chars with "X" in the name of the constant (e.g., "A & B"
// would look for SocialCalc.Constants.s_loc_a_X_b.
//

// SocialCalc.LocalizeString / LocalizeSubstrings were duplicated here and in
// socialcalcviewer.js. Viewer is concatenated after this file in the UMD
// bundle, so viewer's versions always won at runtime — the control-local
// copies were permanently dead code. The viewer copies remain authoritative.

//
// obj = GetSpreadsheetControlObject()
//
// Returns the current spreadsheet control object
//

SpreadsheetControlSC.GetSpreadsheetControlObject = function () {
  // if in viewer mode return CurrentSpreadsheetViewerObject because CurrentSpreadsheetControlObject is null (bug fix)
  var csco =
    SocialCalc.CurrentSpreadsheetControlObject != null
      ? SocialCalc.CurrentSpreadsheetControlObject
      : SocialCalc.CurrentSpreadsheetViewerObject;
  if (csco) return csco;

  //   throw ("No current SpreadsheetControl object.");
};

//
// SetSpreadsheetControlObject(spreadsheet)
//

/** @param {any} spreadsheet */
SpreadsheetControlSC.SetSpreadsheetControlObject = function (spreadsheet: any) {
  SpreadsheetControlSC.CurrentSpreadsheetControlObject = spreadsheet;

  if (SpreadsheetControlSC.Keyboard.focusTable && spreadsheet) {
    SpreadsheetControlSC.Keyboard.focusTable = spreadsheet.editor;
  }
};

// SocialCalc.DoOnResize and SocialCalc.SizeSSDiv are defined in
// socialcalcviewer.js (which overrides them at bundle time); the earlier
// duplicates here have been removed to eliminate dead code.

//
// SocialCalc.SetTab(obj)
//
// The obj argument is either a string with the tab name or a DOM element with an ID
//

/**
 * @param {any} obj Tab name string or DOM element with an ID.
 */
SpreadsheetControlSC.SetTab = function (obj: any) {
  /** @type {any} */
  var newtab;
  /** @type {any} */
  var tname;
  var newtabnum = 0;
  var newview: any;
  var i;
  var vname;
  /** @type {any} */
  var ele;
  var menutabs: any = {};
  var tools: any = {};
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var tabs = spreadsheet.tabs;
  var views: any = spreadsheet.views;

  if (typeof obj == "string") {
    newtab = obj;
  } else {
    newtab = obj.id.slice(spreadsheet.idPrefix.length, -3);
  }

  if (
    spreadsheet.editor.busy && // if busy and switching from "sheet", ignore
    (!tabs[spreadsheet.currentTab].view || tabs[spreadsheet.currentTab].view == "sheet")
  ) {
    for (i = 0; i < tabs.length; i++) {
      if (tabs[i].name == newtab && tabs[i].view && tabs[i].view != "sheet") {
        return;
      }
    }
  }

  if (spreadsheet.tabs[spreadsheet.currentTab].onunclick) {
    spreadsheet.tabs[spreadsheet.currentTab].onunclick(
      spreadsheet,
      spreadsheet.tabs[spreadsheet.currentTab].name,
    );
  }

  for (i = 0; i < tabs.length; i++) {
    tname = tabs[i].name;
    menutabs[tname] = /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + tname + "tab")
    );
    tools[tname] = /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + tname + "tools")
    );
    if (tname == newtab) {
      newtabnum = i;
      tools[tname].style.display = "block";
      menutabs[tname].style.cssText = spreadsheet.tabselectedCSS;
    } else {
      tools[tname].style.display = "none";
      menutabs[tname].style.cssText = spreadsheet.tabplainCSS;
    }
  }

  spreadsheet.currentTab = newtabnum;
  spreadsheet.searchBarDiv.style.display = "";

  if (tabs[newtabnum].onclick) {
    tabs[newtabnum].onclick(spreadsheet, newtab);
  }

  for (vname in views) {
    if ((!tabs[newtabnum].view && vname == "sheet") || tabs[newtabnum].view == vname) {
      views[vname].element.style.display = "block";
      newview = vname;
    } else {
      views[vname].element.style.display = "none";
    }
  }

  SocialCalc.UpdateFindReplaceVisibility(spreadsheet);
  spreadsheet.statuslineDiv.style.display = newview == "sheet" ? "block" : "none";
  SocialCalc.UpdateSpreadsheetChromeLayout(spreadsheet, true);
  if (tabs[newtabnum].onclickFocus) {
    ele = tabs[newtabnum].onclickFocus;
    if (typeof ele == "string") {
      ele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + ele));
      ele.focus();
    }
    SocialCalc.CmdGotFocus(ele);
  } else {
    SocialCalc.KeyboardFocus();
  }

  if (views[newview as any].needsresize && views[newview as any].onresize) {
    views[newview as any].needsresize = false;
    views[newview as any].onresize(spreadsheet, views[newview as any]);
  }

  if (newview == "sheet") {
    spreadsheet.editor.ScheduleRender();
  }

  return;
};

//
// SocialCalc.SpreadsheetControlStatuslineCallback
//

/** @param {any} editor @param {string} status @param {any} arg @param {{[k: string]: any}} params */
SpreadsheetControlSC.SpreadsheetControlStatuslineCallback = function (
  editor: any,
  status: any,
  arg: any,
  params: any,
) {
  var rele1, rele2;

  var ele = /** @type {any} */ ((document as any).getElementById(params.statuslineid));

  if (ele) {
    ele.innerHTML = editor.GetStatuslineString(status, arg, params);
  }

  switch (status) {
    case "cmdendnorender":
    case "calcfinished":
    case "doneposcalc":
      rele1 = /** @type {any} */ ((document as any).getElementById(params.recalcid1));
      rele2 = /** @type {any} */ ((document as any).getElementById(params.recalcid2));
      if (rele1 && rele2) {
        if (editor.context.sheetobj.attribs.needsrecalc == "yes") {
          rele1.style.display = "inline";
          rele2.style.display = "inline";
        } else {
          rele1.style.display = "none";
          rele2.style.display = "none";
        }
      }
      break;

    default:
      break;
  }

  if (status == "cmdendnorender" || status == "cmdend") {
    var protectele = /** @type {any} */ ((document as any).getElementById(params.protectid));
    if (protectele) {
      var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
      var protectedNow = SocialCalc.IsSheetProtected(editor.context.sheetobj);
      protectele.src = spreadsheet.imagePrefix + (protectedNow ? "unlock.png" : "lock.png");
      protectele.title = protectedNow ? "Unprotect Sheet" : "Protect Sheet";
    }
  }
};

//
// SocialCalc.SpreadsheetControlAriaLiveCallback
//
// Announces cell navigation and command errors to assistive technology via
// visually-hidden aria-live regions. Uses textContent exclusively -- sheet
// values and error strings are never concatenated into markup.
//

/** @param {any} editor @param {string} status @param {any} arg @param {{[k: string]: any}} params */
SpreadsheetControlSC.SpreadsheetControlAriaLiveCallback = function (
  editor: any,
  status: any,
  arg: any,
  params: any,
) {
  var statusEle: any, errorEle: any, cell: any, announcement: any;

  switch (status) {
    case "moveecell":
      statusEle = (document as any).getElementById(params.statusid);
      if (!statusEle || !editor.ecell) break;
      cell = editor.context.sheetobj.cells[editor.ecell.coord];
      announcement = editor.ecell.coord;
      if (cell && cell.datavalue != null && cell.datavalue !== "") {
        announcement += ": " + cell.datavalue;
      }
      statusEle.textContent = announcement;
      break;

    case "cmdend":
      errorEle = (document as any).getElementById(params.errorid);
      if (!errorEle) break;
      if (editor.context.sheetobj.lastcommanderror) {
        errorEle.textContent = editor.context.sheetobj.lastcommanderror;
        delete editor.context.sheetobj.lastcommanderror;
      } else {
        errorEle.textContent = "";
      }
      break;

    default:
      break;
  }
};

//
// SocialCalc.UpdateSortRangeProposal(editor)
//
// Updates sort range proposed in the UI in element idPrefix+sortlist
//

/** @param {any} editor */
SpreadsheetControlSC.UpdateSortRangeProposal = function (editor: any) {
  var ele = /** @type {any} */ (
    (document as any).getElementById(
      (SocialCalc.GetSpreadsheetControlObject() as any).idPrefix + "sortlist",
    )
  );
  if (editor.range.hasrange) {
    ele.options[0].text =
      SocialCalc.crToCoord(editor.range.left, editor.range.top) +
      ":" +
      SocialCalc.crToCoord(editor.range.right, editor.range.bottom);
  } else {
    ele.options[0].text = SocialCalc.LocalizeString("[select range]");
  }
};

//
// SocialCalc.LoadColumnChoosers(spreadsheet)
//
// Updates list of columns for choosing which to sort for Major, Minor, and Last sort
//

/** @param {any} spreadsheet */
SpreadsheetControlSC.LoadColumnChoosers = function (spreadsheet: any) {
  var SCLoc = SocialCalc.LocalizeString;

  var sortrange, nrange, rparts, col, colname, sele, oldindex;

  if (spreadsheet.sortrange && spreadsheet.sortrange.indexOf(":") == -1) {
    // sortrange is a named range
    nrange = SocialCalc.Formula.LookupName(spreadsheet.sheet, spreadsheet.sortrange);
    if (nrange.type == "range") {
      rparts = nrange.value.match(/^(.*)\|(.*)\|$/);
      sortrange = rparts[1] + ":" + rparts[2];
    } else {
      sortrange = "A1:A1";
    }
  } else {
    sortrange = spreadsheet.sortrange;
  }
  var range = SocialCalc.ParseRange(sortrange);
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "majorsort"));
  oldindex = sele.selectedIndex;
  sele.options.length = 0;
  sele.options[sele.options.length] = new Option(SCLoc("[None]"), "");
  for (col = range.cr1.col; col <= range.cr2.col; col++) {
    colname = SocialCalc.rcColname(col);
    sele.options[sele.options.length] = new Option(SCLoc("Column ") + colname, colname);
  }
  sele.selectedIndex = oldindex > 1 && oldindex <= range.cr2.col - range.cr1.col + 1 ? oldindex : 1; // restore what was there if reasonable
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "minorsort"));
  oldindex = sele.selectedIndex;
  sele.options.length = 0;
  sele.options[sele.options.length] = new Option(SCLoc("[None]"), "");
  for (col = range.cr1.col; col <= range.cr2.col; col++) {
    colname = SocialCalc.rcColname(col);
    sele.options[sele.options.length] = new Option(colname, colname);
  }
  sele.selectedIndex = oldindex > 0 && oldindex <= range.cr2.col - range.cr1.col + 1 ? oldindex : 0; // default to [none]
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "lastsort"));
  oldindex = sele.selectedIndex;
  sele.options.length = 0;
  sele.options[sele.options.length] = new Option(SCLoc("[None]"), "");
  for (col = range.cr1.col; col <= range.cr2.col; col++) {
    colname = SocialCalc.rcColname(col);
    sele.options[sele.options.length] = new Option(colname, colname);
  }
  sele.selectedIndex = oldindex > 0 && oldindex <= range.cr2.col - range.cr1.col + 1 ? oldindex : 0; // default to [none]
};

//
// SocialCalc.DoButtonCmd(e, buttoninfo, bobj)
//

/** @param {any} e @param {any} buttoninfo @param {any} bobj */
SpreadsheetControlSC.DoButtonCmd = function (e: any, buttoninfo: any, bobj: any) {
  SocialCalc.DoCmd(bobj.element, bobj.functionobj.command);
};

//
// SocialCalc.DoCmd(obj, which)
//
// xxx
//

/** @param {any} obj @param {string} which */
SpreadsheetControlSC.DoCmd = function (obj: any, which: any) {
  var combostr,
    sstr,
    cl,
    i,
    clele,
    slist,
    slistele,
    str,
    sele,
    rele,
    lele,
    ele,
    sortrange,
    nrange,
    rparts;
  var sheet, cell, color, bgcolor, defaultcolor, defaultbgcolor;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;

  switch (which) {
    case "undo":
      spreadsheet.ExecuteCommand("undo", "");
      break;

    case "redo":
      spreadsheet.ExecuteCommand("redo", "");
      break;

    case "toggleprotectsheet":
      sheet = spreadsheet.sheet;
      spreadsheet.ExecuteCommand(
        SocialCalc.IsSheetProtected(sheet) ? "unprotectsheet" : "protectsheet",
        "",
      );
      break;

    case "fill-rowcolstuff":
    // @ts-ignore - intentional fallthrough: fill-* builds the options then runs changed-* logic with which rewritten.
    case "fill-text":
      cl = which.substring(5);
      clele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + cl + "list")
      );
      clele.length = 0;
      for (i = 0; i < SocialCalc.SpreadsheetCmdTable[cl].length; i++) {
        clele.options[i] = new Option(SocialCalc.SpreadsheetCmdTable[cl][i].t);
      }
      which = "changed-" + cl; // fall through to changed code

    case "changed-rowcolstuff":
    case "changed-text":
      cl = which.substring(8);
      clele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + cl + "list")
      );
      slist =
        SocialCalc.SpreadsheetCmdTable.slists[
          SocialCalc.SpreadsheetCmdTable[cl][clele.selectedIndex].s
        ]; // get sList for this command
      slistele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + cl + "slist")
      );
      slistele.length = 0; // reset
      for (i = 0; i < (slist.length || 0); i++) {
        slistele.options[i] = new Option(slist[i].t, slist[i].s);
      }
      return; // nothing else to do

    case "ok-rowcolstuff":
    case "ok-text":
      cl = which.substring(3);
      clele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + cl + "list")
      );
      slistele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + cl + "slist")
      );
      combostr = SocialCalc.SpreadsheetCmdTable[cl][clele.selectedIndex].c;
      sstr = slistele[slistele.selectedIndex].value;
      SocialCalc.SpreadsheetControlExecuteCommand(obj, combostr, sstr);
      break;

    case "ok-setsort":
      lele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "sortlist")
      );
      if (lele.selectedIndex == 0) {
        if (editor.range.hasrange) {
          spreadsheet.sortrange =
            SocialCalc.crToCoord(editor.range.left, editor.range.top) +
            ":" +
            SocialCalc.crToCoord(editor.range.right, editor.range.bottom);
        } else {
          spreadsheet.sortrange = editor.ecell.coord + ":" + editor.ecell.coord;
        }
      } else {
        var val = lele.options[lele.selectedIndex].value;
        if (val == "all") {
          var cells = spreadsheet.sheet.cells;
          var min_col = -1,
            max_col = -1,
            min_row = -1,
            max_row = -1;
          for (var cell_id in cells) {
            var cr = SocialCalc.coordToCr(cell_id);
            if (min_row == -1 || cr.row < min_row) {
              min_row = cr.row;
            }
            if (min_col == -1 || cr.col < min_col) {
              min_col = cr.col;
            }
            if (max_row == -1 || cr.row > max_row) {
              max_row = cr.row;
            }
            if (max_col == -1 || cr.col > max_col) {
              max_col = cr.col;
            }
          }
          spreadsheet.sortrange =
            SocialCalc.crToCoord(min_col, min_row) + ":" + SocialCalc.crToCoord(max_col, max_row);
          lele.options[lele.selectedIndex].text += " (" + spreadsheet.sortrange + ")";
        } else {
          spreadsheet.sortrange = lele.options[lele.selectedIndex].value;
        }
      }
      ele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "sortbutton")
      );
      ele.value = SocialCalc.LocalizeString("Sort ") + spreadsheet.sortrange;
      ele.style.visibility = "visible";
      SocialCalc.LoadColumnChoosers(spreadsheet);
      if (obj && obj.blur) obj.blur();
      SocialCalc.KeyboardFocus();
      return;

    case "dosort":
      if (spreadsheet.sortrange && spreadsheet.sortrange.indexOf(":") == -1) {
        // sortrange is a named range
        nrange = SocialCalc.Formula.LookupName(spreadsheet.sheet, spreadsheet.sortrange);
        if (nrange.type != "range") return;
        rparts = nrange.value.match(/^(.*)\|(.*)\|$/);
        sortrange = rparts[1] + ":" + rparts[2];
      } else {
        sortrange = spreadsheet.sortrange;
      }
      if (sortrange == "A1:A1") return;
      str = "sort " + sortrange + " ";
      sele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "majorsort")
      );
      rele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "majorsortup")
      );
      str += sele.options[sele.selectedIndex].value + (rele.checked ? " up" : " down");
      sele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "minorsort")
      );
      if (sele.selectedIndex > 0) {
        rele = /** @type {any} */ (
          (document as any).getElementById(spreadsheet.idPrefix + "minorsortup")
        );
        str += " " + sele.options[sele.selectedIndex].value + (rele.checked ? " up" : " down");
      }
      sele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "lastsort")
      );
      if (sele.selectedIndex > 0) {
        rele = /** @type {any} */ (
          (document as any).getElementById(spreadsheet.idPrefix + "lastsortup")
        );
        str += " " + sele.options[sele.selectedIndex].value + (rele.checked ? " up" : " down");
      }
      spreadsheet.ExecuteCommand(str, "");
      break;

    case "merge":
      combostr = SocialCalc.SpreadsheetCmdLookup[which] || "";
      sstr = SocialCalc.SpreadsheetCmdSLookup[which] || "";
      spreadsheet.ExecuteCommand(combostr, sstr);
      if (editor.range.hasrange) {
        // set ecell to upper left
        editor.MoveECell(SocialCalc.crToCoord(editor.range.left, editor.range.top));
        editor.RangeRemove();
      }
      break;

    case "movefrom":
      if (editor.range2.hasrange) {
        // toggle if already there
        spreadsheet.context.cursorsuffix = "";
        editor.Range2Remove();
        spreadsheet.ExecuteCommand("redisplay", "");
      } else if (editor.range.hasrange) {
        // set range2 to range or one cell
        editor.range2.top = editor.range.top;
        editor.range2.right = editor.range.right;
        editor.range2.bottom = editor.range.bottom;
        editor.range2.left = editor.range.left;
        editor.range2.hasrange = true;
        editor.MoveECell(SocialCalc.crToCoord(editor.range.left, editor.range.top));
      } else {
        editor.range2.top = editor.ecell.row;
        editor.range2.right = editor.ecell.col;
        editor.range2.bottom = editor.ecell.row;
        editor.range2.left = editor.ecell.col;
        editor.range2.hasrange = true;
      }
      str = editor.range2.hasrange ? "" : "off";
      ele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "button_movefrom")
      );
      ele.src = spreadsheet.imagePrefix + "movefrom" + str + ".gif";
      ele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "button_movepaste")
      );
      ele.src = spreadsheet.imagePrefix + "movepaste" + str + ".gif";
      ele = /** @type {any} */ (
        (document as any).getElementById(spreadsheet.idPrefix + "button_moveinsert")
      );
      ele.src = spreadsheet.imagePrefix + "moveinsert" + str + ".gif";
      if (editor.range2.hasrange) editor.RangeRemove();
      break;

    case "movepaste":
    case "moveinsert":
      if (editor.range2.hasrange) {
        spreadsheet.context.cursorsuffix = "";
        combostr =
          which +
          " " +
          SocialCalc.crToCoord(editor.range2.left, editor.range2.top) +
          ":" +
          SocialCalc.crToCoord(editor.range2.right, editor.range2.bottom) +
          " " +
          editor.ecell.coord;
        spreadsheet.ExecuteCommand(combostr, "");
        editor.Range2Remove();
        ele = /** @type {any} */ (
          (document as any).getElementById(spreadsheet.idPrefix + "button_movefrom")
        );
        ele.src = spreadsheet.imagePrefix + "movefromoff.gif";
        ele = /** @type {any} */ (
          (document as any).getElementById(spreadsheet.idPrefix + "button_movepaste")
        );
        ele.src = spreadsheet.imagePrefix + "movepasteoff.gif";
        ele = /** @type {any} */ (
          (document as any).getElementById(spreadsheet.idPrefix + "button_moveinsert")
        );
        ele.src = spreadsheet.imagePrefix + "moveinsertoff.gif";
      }
      break;

    case "swapcolors":
      sheet = spreadsheet.sheet;
      cell = sheet.GetAssuredCell(editor.ecell.coord);
      defaultcolor = sheet.attribs.defaultcolor
        ? sheet.colors[sheet.attribs.defaultcolor]
        : "rgb(0,0,0)";
      defaultbgcolor = sheet.attribs.defaultbgcolor
        ? sheet.colors[sheet.attribs.defaultbgcolor]
        : "rgb(255,255,255)";
      color = cell.color ? sheet.colors[cell.color] : defaultcolor; // get color
      if (color == defaultbgcolor) color = ""; // going to swap, so if same as background default, use default
      bgcolor = cell.bgcolor ? sheet.colors[cell.bgcolor] : defaultbgcolor;
      if (bgcolor == defaultcolor) bgcolor = ""; // going to swap, so if same as foreground default, use default
      spreadsheet.ExecuteCommand("set %C color " + bgcolor + "%Nset %C bgcolor " + color, "");
      break;

    case "pasteclipboard":
      // Async navigator.clipboard.read() path (see SC.EditorPasteFromClipboardAsync):
      // prefers a text/html payload containing a <table>, falls back to
      // plain text via readText(). Distinct from "paste", which stays
      // synchronous over the SocialCalc-internal in-memory clipboard.
      void SocialCalc.EditorPasteFromClipboardAsync(editor);
      break;

    default:
      combostr = SocialCalc.SpreadsheetCmdLookup[which] || "";
      sstr = SocialCalc.SpreadsheetCmdSLookup[which] || "";
      spreadsheet.ExecuteCommand(combostr, sstr);
      break;
  }

  if (obj && obj.blur) obj.blur();
  SocialCalc.KeyboardFocus();
};

SpreadsheetControlSC.SpreadsheetCmdLookup = {
  copy: "copy %C all",
  cut: "cut %C all",
  paste: "paste %C all",
  pasteformats: "paste %C formats",
  lock: "set %C readonly yes",
  unlock: "set %C readonly no",
  delete: "erase %C formulas",
  filldown: "filldown %C all",
  fillright: "fillright %C all",
  erase: "erase %C all",
  borderon: "set %C bt %S%Nset %C br %S%Nset %C bb %S%Nset %C bl %S",
  borderoff: "set %C bt %S%Nset %C br %S%Nset %C bb %S%Nset %C bl %S",
  merge: "merge %C",
  unmerge: "unmerge %C",
  "align-left": "set %C cellformat left",
  "align-center": "set %C cellformat center",
  "align-right": "set %C cellformat right",
  "align-default": "set %C cellformat",
  insertrow: "insertrow %C",
  insertcol: "insertcol %C",
  deleterow: "deleterow %C",
  deletecol: "deletecol %C",
  hiderow: "set %H hide yes",
  hidecol: "set %W hide yes",
  undo: "undo",
  redo: "redo",
  recalc: "recalc",
  protectsheet: "protectsheet",
  unprotectsheet: "unprotectsheet",
  unlockcell: "set %C unlocked yes",
  lockcell: "set %C unlocked no",
};

SpreadsheetControlSC.SpreadsheetCmdSLookup = {
  borderon: "1px solid rgb(0,0,0)",
  borderoff: "",
};

/******* NO LONGER USED

SpreadsheetControlSC.SpreadsheetCmdTable = {
 cmd: [
  {t:"Fill Right", s:"ffal", c:"fillright %C %S"},
  {t:"Fill Down", s:"ffal", c:"filldown %C %S"},
  {t:"Copy", s:"all", c:"copy %C %S"},
  {t:"Cut", s:"all", c:"cut %C %S"},
  {t:"Paste", s:"ffal", c:"paste %C %S"},
  {t:"Erase", s:"ffal", c:"erase %C %S"},
  {t:"Insert", s:"rowcol", c:"insert%S %C"},
  {t:"Delete", s:"rowcol", c:"delete%S %C"},
  {t:"Merge Cells", s:"none", c:"merge %C"},
  {t:"Unmerge", s:"none", c:"unmerge %C"},
  {t:"Sort", s:"sortcol", c:"sort %R %S"},
  {t:"Cell Color", s:"colors", c:"set %C color %S"},
  {t:"Cell Background", s:"colors", c:"set %C bgcolor %S"},
  {t:"Cell Number Format", s:"ntvf", c:"set %C nontextvalueformat %S"},
  {t:"Cell Font", s:"fonts", c:"set %C font %S"},
  {t:"Cell Align", s:"cellformat", c:"set %C cellformat %S"},
  {t:"Cell Borders", s:"borderOnOff", c:"set %C bt %S%Nset %C br %S%Nset %C bb %S%Nset %C bl %S"},
  {t:"Column Width", s:"colWidths", c:"set %W width %S"},
  {t:"Default Color", s:"colors", c:"set sheet defaultcolor %S"},
  {t:"Default Background", s:"colors", c:"set sheet defaultbgcolor %S"},
  {t:"Default Number Format", s:"ntvf", c:"set sheet defaultnontextvalueformat %S"},
  {t:"Default Font", s:"fonts", c:"set sheet defaultfont %S"},
  {t:"Default Text Align", s:"cellformat", c:"set sheet defaulttextformat %S"},
  {t:"Default Number Align", s:"cellformat", c:"set sheet defaultnontextformat %S"},
  {t:"Default Column Width", s:"colWidths", c:"set sheet defaultcolwidth %S"}
  ],
 rowcolstuff: [
  {t:"Insert", s:"rowcol", c:"insert%S %C"},
  {t:"Delete", s:"rowcol", c:"delete%S %C"},
  {t:"Paste", s:"ffal", c:"paste %C %S"},
  {t:"Erase", s:"ffal", c:"erase %C %S"},
  {t:"Fill Right", s:"ffal", c:"fillright %C %S"},
  {t:"Fill Down", s:"ffal", c:"filldown %C %S"}
  ],
 text: [
  {t:"Cell Color", s:"colors", c:"set %C color %S"},
  {t:"Cell Background", s:"colors", c:"set %C bgcolor %S"},
  {t:"Cell Number Format", s:"ntvf", c:"set %C nontextvalueformat %S"},
  {t:"Cell Text Format", s:"tvf", c:"set %C textvalueformat %S"},
  {t:"Cell Font", s:"fonts", c:"set %C font %S"},
  {t:"Cell Align", s:"cellformat", c:"set %C cellformat %S"},
  {t:"Default Color", s:"colors", c:"set sheet defaultcolor %S"},
  {t:"Default Background", s:"colors", c:"set sheet defaultbgcolor %S"},
  {t:"Default Number Format", s:"ntvf", c:"set sheet defaultnontextvalueformat %S"},
  {t:"Default Text Format", s:"tvf", c:"set sheet defaulttextvalueformat %S"},
  {t:"Default Font", s:"fonts", c:"set sheet defaultfont %S"},
  {t:"Default Text Align", s:"cellformat", c:"set sheet defaulttextformat %S"},
  {t:"Default Number Align", s:"cellformat", c:"set sheet defaultnontextformat %S"}
  ],
 slists: {
  "colors": [
   {t:"Default", s:""},
   {t:"Black", s:"rgb(0,0,0)"},
   {t:"Dark Gray", s:"rgb(102,102,102)"}, // #666
   {t:"Gray", s:"rgb(204,204,204)"}, // #CCC
   {t:"White", s:"rgb(255,255,255)"},
   {t:"Red", s:"rgb(255,0,0)"},
   {t:"Dark Red", s:"rgb(153,0,0)"},
   {t:"Orange", s:"rgb(255,153,0)"},
   {t:"Yellow", s:"rgb(255,255,0)"},
   {t:"Light Yellow", s:"rgb(255,255,204)"},
   {t:"Green", s:"rgb(0,255,0)"},
   {t:"Dark Green", s:"rgb(0,153,0)"},
   {t:"Blue", s:"rgb(0,0,255)"},
   {t:"Dark Blue", s:"rgb(0,0,153)"},
   {t:"Light Blue", s:"rgb(204,204,255)"}
   ],
  "fonts": [ // style weight size family
   {t:"Default", s:""},
   {t:"Bold", s:"normal bold * *"},
   {t:"Italic", s:"italic normal * *"},
   {t:"Small", s:"* small *"},
   {t:"Medium", s:"* medium *"},
   {t:"Large", s:"* large *"},
   {t:"Bold Small", s:"normal bold small *"},
   {t:"Bold Medium", s:"normal bold medium *"},
   {t:"Bold Large", s:"normal bold large *"}
   ],
  "cellformat": [
   {t:"Default", s:""},
   {t:"Left", s:"left"},
   {t:"Right", s:"right"},
   {t:"Center", s:"center"}
   ],
  "borderOnOff": [
   {t:"On", s:"1px solid rgb(0,0,0)"},
   {t:"Off", s:""}
   ],
  "colWidths": [
   {t:"Default", s:""},
   {t:"20", s:"20"},
   {t:"40", s:"40"},
   {t:"60", s:"60"},
   {t:"80", s:"80"},
   {t:"100", s:"100"},
   {t:"120", s:"120"},
   {t:"140", s:"140"},
   {t:"160", s:"160"},
   {t:"180", s:"180"},
   {t:"200", s:"200"},
   {t:"220", s:"220"},
   {t:"240", s:"240"},
   {t:"260", s:"260"},
   {t:"280", s:"280"},
   {t:"300", s:"300"}
   ],
  "ntvf": [
   {t:"Default", s:""},
   {t:"1234", s:"0"},
   {t:"1,234", s:"#,##0"},
   {t:"1,234.5", s:"#,##0.0"},
   {t:"1,234.56", s:"#,##0.00"},
   {t:"1,234.567", s:"#,##0.000"},
   {t:"1,234%", s:"#,##0%"},
   {t:"1,234.5%", s:"#,##0.0%"},
   {t:"(1,234)", s:"#,##0_);(#,##0)"},
   {t:"(1,234.5)", s:"#,##0.0_);(#,##0.0)"},
   {t:"(1,234.56)", s:"#,##0.00_);(#,##0.00)"},
   {t:"00", s:"00"},
   {t:"000", s:"000"},
   {t:"0000", s:"0000"},
   {t:"$1,234.56", s:"$#,##0.00"},
   {t:"2006-01-04", s:"yyyy-mm-dd"},
   {t:"01:23:45", s:"hh:mm:ss"},
   {t:"2006-01-04 01:23:45", s:"yyyy-mm-dd hh:mm:ss"},
   {t:"Hidden", s:"hidden"}
   ],
  "tvf": [
   {t:"Default", s:""},
   {t:"Automatic", s:"general"},
   {t:"Plain Text", s:"text-plain"},
   {t:"HTML", s:"text-html"},
   {t:"Wiki", s:"text-wiki"},
   {t:"Hidden", s:"hidden"}
   ],
  "ffal": [ // Formulas, Formats, All
   {t:"All", s:"all"},
   {t:"Contents", s:"formulas"},
   {t:"Formats", s:"formats"}
   ],
  "all": [ // All
   {t:"All", s:"all"}
   ],
  "rowcol": [
   {t:"Row", s:"row"},
   {t:"Column", s:"col"}
   ],
  "sortcol": [
   {t:"A up", s:"A up"},
   {t:"B up", s:"B up"},
   {t:"C up", s:"C up"},
   {t:"A down", s:"A down"},
   {t:"B down", s:"B down"},
   {t:"C down", s:"C down"},
   {t:"A, B, C up", s:"A up B up C up"}
   ],
  "none": [ // nothing
   {t:" ", s:" "}
   ]
  }
 }
*********/

//
// SocialCalc.SpreadsheetControlExecuteCommand(obj, combostr, sstr)
//
// xxx
//

/** @param {any} obj @param {string} combostr @param {string} [sstr] */
SpreadsheetControlSC.SpreadsheetControlExecuteCommand = function (
  obj: any,
  combostr: any,
  sstr: any,
) {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var eobj = spreadsheet.editor;
  var str: any = {};
  str.P = "%";
  str.N = "\n";
  if (eobj.range.hasrange) {
    str.R =
      SocialCalc.crToCoord(eobj.range.left, eobj.range.top) +
      ":" +
      SocialCalc.crToCoord(eobj.range.right, eobj.range.bottom);
    str.C = str.R;
    str.W = SocialCalc.rcColname(eobj.range.left) + ":" + SocialCalc.rcColname(eobj.range.right);
    str.H = eobj.range.top + ":" + eobj.range.bottom;
  } else if (eobj.ecell) {
    str.C = eobj.ecell.coord;
    str.R = eobj.ecell.coord + ":" + eobj.ecell.coord;
    str.W = SocialCalc.rcColname(SocialCalc.coordToCr(eobj.ecell.coord).col);
    str.H = SocialCalc.coordToCr(eobj.ecell.coord).row;
  } else {
    str.C = "A1";
    str.R = "A1:A1";
    str.W = SocialCalc.rcColname(SocialCalc.coordToCr("A1").col);
    str.H = SocialCalc.coordToCr("A1").row;
  }
  str.S = sstr;
  combostr = combostr.replace(/%C/g, str.C);
  combostr = combostr.replace(/%R/g, str.R);
  combostr = combostr.replace(/%N/g, str.N);
  combostr = combostr.replace(/%S/g, str.S);
  combostr = combostr.replace(/%W/g, str.W);
  combostr = combostr.replace(/%H/g, str.H);
  combostr = combostr.replace(/%P/g, str.P);

  eobj.EditorScheduleSheetCommands(combostr, true, false);
};

//
// result = SocialCalc.SpreadsheetControlCreateSheetHTML(spreadsheet)
//
// Returns the HTML representation of the whole spreadsheet
//

/** @param {any} spreadsheet */
SpreadsheetControlSC.SpreadsheetControlCreateSheetHTML = function (spreadsheet: any) {
  var context, div, ele;

  var result = "";

  context = new SocialCalc.RenderContext(spreadsheet.sheet);
  div = document.createElement("div");
  ele = context.RenderSheet(null, { type: "html" });
  div.appendChild(ele);
  result = div.innerHTML;
  return result;
};

//
// result = SocialCalc.SpreadsheetControlCreateCellHTML(spreadsheet, coord, linkstyle)
//
// Returns the HTML representation of a cell. Blank is "", not "&nbsp;".
//

/** @param {any} spreadsheet @param {string} coord @param {any} [linkstyle] */
SpreadsheetControlSC.SpreadsheetControlCreateCellHTML = function (
  spreadsheet: any,
  coord: any,
  linkstyle: any,
) {
  var result = "";
  var cell = spreadsheet.sheet.cells[coord];

  if (!cell) return "";

  if (cell.displaystring == undefined) {
    result = SocialCalc.FormatValueForDisplay(
      spreadsheet.sheet,
      cell.datavalue,
      coord,
      linkstyle || spreadsheet.context.defaultHTMLlinkstyle,
    );
  } else {
    result = cell.displaystring;
  }

  if (result == "&nbsp;") result = "";

  return result;
};

//
// result = SocialCalc.SpreadsheetControlCreateCellHTMLSave(spreadsheet, range, linkstyle)
//
// Returns the HTML representation of a range of cells, or the whole sheet if range is null.
// The form is:
//    version:1.0
//    coord:cell-HTML
//    coord:cell-HTML
//    ...
//
// Empty cells are skipped. The cell-HTML is encoded with ":"=>"\c", newline=>"\n", and "\"=>"\b".
//

/** @param {any} spreadsheet @param {string} [range] @param {any} [linkstyle] */
SpreadsheetControlSC.SpreadsheetControlCreateCellHTMLSave = function (
  spreadsheet: any,
  range: any,
  linkstyle: any,
) {
  var cr1, cr2, row, col, coord, cell, cellHTML;
  var result = [];
  var prange;

  if (range) {
    prange = SocialCalc.ParseRange(range);
  } else {
    prange = {
      cr1: { row: 1, col: 1 },
      cr2: { row: spreadsheet.sheet.attribs.lastrow, col: spreadsheet.sheet.attribs.lastcol },
    };
  }
  cr1 = prange.cr1;
  cr2 = prange.cr2;

  result.push("version:1.0");

  for (row = cr1.row; row <= cr2.row; row++) {
    for (col = cr1.col; col <= cr2.col; col++) {
      coord = SocialCalc.crToCoord(col, row);
      cell = spreadsheet.sheet.cells[coord];
      if (!cell) continue;
      if (cell.displaystring == undefined) {
        cellHTML = SocialCalc.FormatValueForDisplay(
          spreadsheet.sheet,
          cell.datavalue,
          coord,
          linkstyle || spreadsheet.context.defaultHTMLlinkstyle,
        );
      } else {
        cellHTML = cell.displaystring;
      }
      if (cellHTML == "&nbsp;") continue;
      result.push(coord + ":" + SocialCalc.encodeForSave(cellHTML));
    }
  }

  result.push(""); // one extra to get extra \n
  return result.join("\n");
};

//
// Formula Bar Button Routines
//

SpreadsheetControlSC.SpreadsheetControl.DoFunctionList = function () {
  var i, str, ele;

  var scf = SocialCalc.Formula as any;
  var scc = SocialCalc.Constants;
  var fcl = scc.function_classlist;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = spreadsheet.idPrefix + "function";

  ele = /** @type {any} */ ((document as any).getElementById(idp + "dialog"));
  if (ele) return; // already have one

  scf.FillFunctionInfo();

  str =
    '<table><tr><td><span style="font-size:x-small;font-weight:bold">%loc!Category!</span><br>' +
    '<select id="' +
    idp +
    'class" size="' +
    fcl.length +
    '" style="width:120px;" onchange="SocialCalc.SpreadsheetControl.FunctionClassChosen(this.options[this.selectedIndex].value);">';
  for (i = 0; i < fcl.length; i++) {
    str +=
      '<option value="' +
      fcl[i] +
      '"' +
      (i == 0 ? " selected>" : ">") +
      SocialCalc.special_chars(scf.FunctionClasses[fcl[i]].name) +
      "</option>";
  }
  str +=
    '</select></td><td>&nbsp;&nbsp;</td><td id="' +
    idp +
    'list"><span style="font-size:x-small;font-weight:bold">%loc!Functions!</span><br>' +
    '<select id="' +
    idp +
    'name" size="' +
    fcl.length +
    '" style="width:240px;" ' +
    'onchange="SocialCalc.SpreadsheetControl.FunctionChosen(this.options[this.selectedIndex].value);" ondblclick="SocialCalc.SpreadsheetControl.DoFunctionPaste();">';
  str += SpreadsheetControlSC.SpreadsheetControl.GetFunctionNamesStr("all");
  str +=
    '</td></tr><tr><td colspan="3">' +
    '<div id="' +
    idp +
    'desc" style="width:380px;height:80px;overflow:auto;font-size:x-small;">' +
    SpreadsheetControlSC.SpreadsheetControl.GetFunctionInfoStr(
      scf.FunctionClasses[fcl[0]].items[0],
    ) +
    "</div>" +
    '<div style="width:380px;text-align:right;padding-top:6px;font-size:small;">' +
    '<input type="button" value="%loc!Paste!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.DoFunctionPaste();">&nbsp;' +
    '<input type="button" value="%loc!Cancel!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.HideFunctions();"></div>' +
    "</td></tr></table>";

  var main = document.createElement("div");
  main.id = idp + "dialog";

  main.style.position = "absolute";

  var vp = SocialCalc.GetViewportInfo();
  var pos = SocialCalc.GetElementPositionWithScroll(spreadsheet.spreadsheetDiv);

  main.style.top = vp.height / 3 - pos.top + "px";
  main.style.left = vp.width / 3 - pos.left + "px";
  main.style.zIndex = "100";
  main.style.backgroundColor = "#FFF";
  main.style.border = "1px solid black";

  main.style.width = "400px";

  str =
    '<table cellspacing="0" cellpadding="0" style="border-bottom:1px solid black;"><tr>' +
    '<td style="font-size:10px;cursor:default;width:100%;background-color:#999;color:#FFF;">' +
    "&nbsp;%loc!Function List!" +
    "</td>" +
    '<td style="font-size:10px;cursor:default;color:#666;" onclick="SocialCalc.SpreadsheetControl.HideFunctions();">&nbsp;X&nbsp;</td></tr></table>' +
    '<div style="background-color:#DDD;">' +
    str +
    "</div>";

  str = SocialCalc.LocalizeSubstrings(str);

  main.innerHTML = str;

  SocialCalc.DragRegister(
    ((main.firstChild as any).firstChild as any).firstChild as any,
    true,
    true,
    {
      MouseDown: SocialCalc.DragFunctionStart,
      MouseMove: SocialCalc.DragFunctionPosition,
      MouseUp: SocialCalc.DragFunctionPosition,
      Disabled: null,
      positionobj: main,
    },
    spreadsheet.spreadsheetDiv,
  );

  spreadsheet.spreadsheetDiv.appendChild(main);

  ele = /** @type {any} */ ((document as any).getElementById(idp + "name"));
  ele.focus();
  SocialCalc.CmdGotFocus(ele);
  //!!! need to do keyboard handling: if esc, hide; if All, letter scrolls to there
};

/** @param {string} [cname] */
SpreadsheetControlSC.SpreadsheetControl.GetFunctionNamesStr = function (cname: any) {
  var i, f;
  var scf = SocialCalc.Formula as any;
  var str = "";

  f = scf.FunctionClasses[cname || "all"];
  for (i = 0; i < f.items.length; i++) {
    str +=
      '<option value="' +
      f.items[i] +
      '"' +
      (i == 0 ? " selected>" : ">") +
      f.items[i] +
      "</option>";
  }

  return str;
};

/** @param {string} cname @param {any} ele */
SpreadsheetControlSC.SpreadsheetControl.FillFunctionNames = function (cname: any, ele: any) {
  var i, f;
  var scf = SocialCalc.Formula as any;

  ele.length = 0;
  f = scf.FunctionClasses[cname];
  for (i = 0; i < f.items.length; i++) {
    ele.options[i] = new Option(f.items[i], f.items[i]);
    if (i == 0) {
      ele.options[i].selected = true;
    }
  }
};

/** @param {string} fname */
SpreadsheetControlSC.SpreadsheetControl.GetFunctionInfoStr = function (fname: any) {
  var scf = SocialCalc.Formula as any;
  var f = scf.FunctionList[fname];
  var scsc = SocialCalc.special_chars;

  var str = "<b>" + fname + "(" + scsc(scf.FunctionArgString(fname)) + ")</b><br>";
  str += scsc(f[3]);

  return str;
};

/** @param {string} cname */
SpreadsheetControlSC.SpreadsheetControl.FunctionClassChosen = function (cname: any) {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = spreadsheet.idPrefix + "function";
  var scf = SocialCalc.Formula as any;

  SpreadsheetControlSC.SpreadsheetControl.FillFunctionNames(
    cname,
    /** @type {any} */ ((document as any).getElementById(idp + "name")),
  );

  SpreadsheetControlSC.SpreadsheetControl.FunctionChosen(scf.FunctionClasses[cname].items[0]);
};

/** @param {string} fname */
SpreadsheetControlSC.SpreadsheetControl.FunctionChosen = function (fname: any) {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = spreadsheet.idPrefix + "function";

  /** @type {any} */ ((document as any).getElementById(idp + "desc")).innerHTML =
    SpreadsheetControlSC.SpreadsheetControl.GetFunctionInfoStr(fname);
};

SpreadsheetControlSC.SpreadsheetControl.HideFunctions = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;

  var ele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "functiondialog")
  );
  ele.innerHTML = "";

  SocialCalc.DragUnregister(ele);

  SocialCalc.KeyboardFocus();

  if (ele.parentNode) {
    ele.parentNode.removeChild(ele);
  }
};

SpreadsheetControlSC.SpreadsheetControl.DoFunctionPaste = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var ele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "functionname")
  );
  var mele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "multilinetextarea")
  );

  var text = ele.value + "(";

  SpreadsheetControlSC.SpreadsheetControl.HideFunctions();

  if (mele) {
    // multi-line editing is in progress
    mele.value += text;
    mele.focus();
    SocialCalc.CmdGotFocus(mele);
  } else {
    editor.EditorAddToInput(text, "=");
  }
};

SpreadsheetControlSC.SpreadsheetControl.DoMultiline = function () {
  var SCLocSS = SocialCalc.LocalizeSubstrings;

  var str, ele, text;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var wval = editor.workingvalues;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = spreadsheet.idPrefix + "multiline";

  ele = /** @type {any} */ ((document as any).getElementById(idp + "dialog"));
  if (ele) return; // already have one

  switch (editor.state) {
    case "start":
      wval.ecoord = editor.ecell.coord;
      wval.erow = editor.ecell.row;
      wval.ecol = editor.ecell.col;
      editor.RangeRemove();
      text = SocialCalc.GetCellContents(editor.context.sheetobj, wval.ecoord);
      break;

    case "input":
    case "inputboxdirect":
      text = editor.inputBox.GetText();
      break;
  }

  editor.inputBox.element.disabled = true;

  text = SocialCalc.special_chars(text);

  str =
    '<textarea id="' +
    idp +
    'textarea" style="width:380px;height:120px;margin:10px 0px 0px 6px;">' +
    text +
    "</textarea>" +
    '<div style="width:380px;text-align:right;padding:6px 0px 4px 6px;font-size:small;">' +
    SCLocSS(
      '<input type="button" value="%loc!Set Cell Contents!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.DoMultilinePaste();">&nbsp;' +
        '<input type="button" value="%loc!Clear!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.DoMultilineClear();">&nbsp;' +
        '<input type="button" value="%loc!Cancel!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.HideMultiline();"></div>' +
        "</div>",
    );

  var main = document.createElement("div");
  main.id = idp + "dialog";

  main.style.position = "absolute";

  var vp = SocialCalc.GetViewportInfo();
  var pos = SocialCalc.GetElementPositionWithScroll(spreadsheet.spreadsheetDiv);

  main.style.top = vp.height / 3 - pos.top + "px";
  main.style.left = vp.width / 3 - pos.left + "px";
  main.style.zIndex = "100";
  main.style.backgroundColor = "#FFF";
  main.style.border = "1px solid black";

  main.style.width = "400px";

  main.innerHTML =
    '<table cellspacing="0" cellpadding="0" style="border-bottom:1px solid black;"><tr>' +
    '<td style="font-size:10px;cursor:default;width:100%;background-color:#999;color:#FFF;">' +
    SCLocSS("&nbsp;%loc!Multi-line Input Box!") +
    "</td>" +
    '<td style="font-size:10px;cursor:default;color:#666;" onclick="SocialCalc.SpreadsheetControl.HideMultiline();">&nbsp;X&nbsp;</td></tr></table>' +
    '<div style="background-color:#DDD;">' +
    str +
    "</div>";

  SocialCalc.DragRegister(
    ((main.firstChild as any).firstChild as any).firstChild as any,
    true,
    true,
    {
      MouseDown: SocialCalc.DragFunctionStart,
      MouseMove: SocialCalc.DragFunctionPosition,
      MouseUp: SocialCalc.DragFunctionPosition,
      Disabled: null,
      positionobj: main,
    },
    spreadsheet.spreadsheetDiv,
  );

  spreadsheet.spreadsheetDiv.appendChild(main);

  ele = /** @type {any} */ ((document as any).getElementById(idp + "textarea"));
  ele.focus();
  SocialCalc.CmdGotFocus(ele);
  //!!! need to do keyboard handling: if esc, hide?
};

SpreadsheetControlSC.SpreadsheetControl.HideMultiline = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;

  var ele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "multilinedialog")
  );
  ele.innerHTML = "";

  SocialCalc.DragUnregister(ele);

  SocialCalc.KeyboardFocus();

  if (ele.parentNode) {
    ele.parentNode.removeChild(ele);
  }

  switch (editor.state) {
    case "start":
      editor.inputBox.DisplayCellContents(null);
      break;

    case "input":
    case "inputboxdirect":
      editor.inputBox.element.disabled = false;
      editor.inputBox.Focus();
      break;
  }
};

SpreadsheetControlSC.SpreadsheetControl.DoMultilineClear = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;

  var ele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "multilinetextarea")
  );

  ele.value = "";
  ele.focus();
};

SpreadsheetControlSC.SpreadsheetControl.DoMultilinePaste = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var wval = editor.workingvalues;

  var ele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "multilinetextarea")
  );

  var text = ele.value;

  SpreadsheetControlSC.SpreadsheetControl.HideMultiline();

  switch (editor.state) {
    case "start":
      wval.partialexpr = "";
      wval.ecoord = editor.ecell.coord;
      wval.erow = editor.ecell.row;
      wval.ecol = editor.ecell.col;
      break;
    case "input":
    case "inputboxdirect":
      editor.inputBox.Blur();
      editor.inputBox.ShowInputBox(false);
      editor.state = "start";
      break;
  }

  editor.EditorSaveEdit(text);
};

SpreadsheetControlSC.SpreadsheetControl.DoLink = function () {
  var SCLoc = SocialCalc.LocalizeString;

  var str, ele, text, cell, setformat, popup;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var wval = editor.workingvalues;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = spreadsheet.idPrefix + "link";

  ele = /** @type {any} */ ((document as any).getElementById(idp + "dialog"));
  if (ele) return; // already have one

  switch (editor.state) {
    case "start":
      wval.ecoord = editor.ecell.coord;
      wval.erow = editor.ecell.row;
      wval.ecol = editor.ecell.col;
      editor.RangeRemove();
      text = SocialCalc.GetCellContents(editor.context.sheetobj, wval.ecoord);
      break;

    case "input":
    case "inputboxdirect":
      text = editor.inputBox.GetText();
      break;
  }

  editor.inputBox.element.disabled = true;

  if (text.charAt(0) == "'") {
    text = text.slice(1);
  }

  var parts = SocialCalc.ParseCellLinkText(text);

  text = SocialCalc.special_chars(text);

  cell = spreadsheet.sheet.cells[editor.ecell.coord];
  // set to link format, but don't override
  setformat = !cell || !cell.textvalueformat ? " checked" : "";

  popup = parts.newwin ? " checked" : "";

  str =
    '<div style="padding:6px 0px 4px 6px;">' +
    '<span style="font-size:smaller;">' +
    SCLoc("Description") +
    "</span><br>" +
    '<input type="text" id="' +
    idp +
    'desc" style="width:380px;" value="' +
    SocialCalc.special_chars(parts.desc) +
    '"><br>' +
    '<span style="font-size:smaller;">' +
    SCLoc("URL") +
    "</span><br>" +
    '<input type="text" id="' +
    idp +
    'url" style="width:380px;" value="' +
    SocialCalc.special_chars(parts.url) +
    '"><br>';
  if (SocialCalc.Callbacks.MakePageLink) {
    // only show if handling pagenames here
    str +=
      '<span style="font-size:smaller;">' +
      SCLoc("Page Name") +
      "</span><br>" +
      '<input type="text" id="' +
      idp +
      'pagename" style="width:380px;" value="' +
      SocialCalc.special_chars(parts.pagename) +
      '"><br>' +
      '<span style="font-size:smaller;">' +
      SCLoc("Workspace") +
      "</span><br>" +
      '<input type="text" id="' +
      idp +
      'workspace" style="width:380px;" value="' +
      SocialCalc.special_chars(parts.workspace) +
      '"><br>';
  }
  str += SocialCalc.LocalizeSubstrings(
    '<input type="checkbox" id="' +
      idp +
      'format"' +
      setformat +
      ">&nbsp;" +
      '<span style="font-size:smaller;">%loc!Set to Link format!</span><br>' +
      '<input type="checkbox" id="' +
      idp +
      'popup"' +
      popup +
      ">&nbsp;" +
      '<span style="font-size:smaller;">%loc!Show in new browser window!</span>' +
      "</div>" +
      '<div style="width:380px;text-align:right;padding:6px 0px 4px 6px;font-size:small;">' +
      '<input type="button" value="%loc!Set Cell Contents!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.DoLinkPaste();">&nbsp;' +
      '<input type="button" value="%loc!Clear!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.DoLinkClear();">&nbsp;' +
      '<input type="button" value="%loc!Cancel!" style="font-size:smaller;" onclick="SocialCalc.SpreadsheetControl.HideLink();"></div>' +
      "</div>",
  );

  var main = document.createElement("div");
  main.id = idp + "dialog";

  main.style.position = "absolute";

  var vp = SocialCalc.GetViewportInfo();
  var pos = SocialCalc.GetElementPositionWithScroll(spreadsheet.spreadsheetDiv);

  main.style.top = vp.height / 3 - pos.top + "px";
  main.style.left = vp.width / 3 - pos.left + "px";
  main.style.zIndex = "100";
  main.style.backgroundColor = "#FFF";
  main.style.border = "1px solid black";

  main.style.width = "400px";

  main.innerHTML =
    '<table cellspacing="0" cellpadding="0" style="border-bottom:1px solid black;"><tr>' +
    '<td style="font-size:10px;cursor:default;width:100%;background-color:#999;color:#FFF;">' +
    "&nbsp;" +
    SCLoc("Link Input Box") +
    "</td>" +
    '<td style="font-size:10px;cursor:default;color:#666;" onclick="SocialCalc.SpreadsheetControl.HideLink();">&nbsp;X&nbsp;</td></tr></table>' +
    '<div style="background-color:#DDD;">' +
    str +
    "</div>";

  SocialCalc.DragRegister(
    ((main.firstChild as any).firstChild as any).firstChild as any,
    true,
    true,
    {
      MouseDown: SocialCalc.DragFunctionStart,
      MouseMove: SocialCalc.DragFunctionPosition,
      MouseUp: SocialCalc.DragFunctionPosition,
      Disabled: null,
      positionobj: main,
    },
    spreadsheet.spreadsheetDiv,
  );

  spreadsheet.spreadsheetDiv.appendChild(main);

  ele = /** @type {any} */ ((document as any).getElementById(idp + "url"));
  ele.focus();
  SocialCalc.CmdGotFocus(ele);
  //!!! need to do keyboard handling: if esc, hide?
};

SpreadsheetControlSC.SpreadsheetControl.HideLink = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;

  var ele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkdialog")
  );
  ele.innerHTML = "";

  SocialCalc.DragUnregister(ele);

  SocialCalc.KeyboardFocus();

  if (ele.parentNode) {
    ele.parentNode.removeChild(ele);
  }

  switch (editor.state) {
    case "start":
      editor.inputBox.DisplayCellContents(null);
      break;

    case "input":
    case "inputboxdirect":
      editor.inputBox.element.disabled = false;
      editor.inputBox.Focus();
      break;
  }
};

SpreadsheetControlSC.SpreadsheetControl.DoLinkClear = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;

  /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "linkdesc")).value =
    "";
  /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkpagename")
  ).value = "";
  /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkworkspace")
  ).value = "";

  var ele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "linkurl"));
  ele.value = "";
  ele.focus();
};

SpreadsheetControlSC.SpreadsheetControl.DoLinkPaste = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var wval = editor.workingvalues;

  var descele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkdesc")
  );
  var urlele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkurl")
  );
  var pagenameele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkpagename")
  );
  var workspaceele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkworkspace")
  );
  var formatele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkformat")
  );
  var popupele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "linkpopup")
  );

  var text = "";

  var ltsym, gtsym, obsym, cbsym;

  if (popupele.checked) {
    ltsym = "<<";
    gtsym = ">>";
    obsym = "[[";
    cbsym = "]]";
  } else {
    ltsym = "<";
    gtsym = ">";
    obsym = "[";
    cbsym = "]";
  }

  if (pagenameele && pagenameele.value) {
    if (workspaceele.value) {
      text = descele.value + "{" + workspaceele.value + obsym + pagenameele.value + cbsym + "}";
    } else {
      text = descele.value + obsym + pagenameele.value + cbsym;
    }
  } else {
    text = descele.value + ltsym + urlele.value + gtsym;
  }

  SpreadsheetControlSC.SpreadsheetControl.HideLink();

  switch (editor.state) {
    case "start":
      wval.partialexpr = "";
      wval.ecoord = editor.ecell.coord;
      wval.erow = editor.ecell.row;
      wval.ecol = editor.ecell.col;
      break;
    case "input":
    case "inputboxdirect":
      editor.inputBox.Blur();
      editor.inputBox.ShowInputBox(false);
      editor.state = "start";
      break;
  }

  if (formatele.checked) {
    SocialCalc.SpreadsheetControlExecuteCommand(null, "set %C textvalueformat text-link", "");
  }

  editor.EditorSaveEdit(text);
};

SpreadsheetControlSC.SpreadsheetControl.DoSum = function () {
  var cmd, cell, row, col, sel, cr, foundvalue;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var sheet = editor.context.sheetobj;

  if (editor.range.hasrange) {
    sel =
      SocialCalc.crToCoord(editor.range.left, editor.range.top) +
      ":" +
      SocialCalc.crToCoord(editor.range.right, editor.range.bottom);
    cmd =
      "set " +
      SocialCalc.crToCoord(editor.range.right, editor.range.bottom + 1) +
      " formula sum(" +
      sel +
      ")";
  } else {
    row = editor.ecell.row - 1;
    col = editor.ecell.col;
    if (row <= 1) {
      cmd = "set " + editor.ecell.coord + " constant e#REF! 0 #REF!";
    } else {
      foundvalue = false;
      while (row > 0) {
        cr = SocialCalc.crToCoord(col, row);
        cell = sheet.GetAssuredCell(cr);
        if (!cell.datatype || cell.datatype == "t") {
          if (foundvalue) {
            row++;
            break;
          }
        } else {
          foundvalue = true;
        }
        row--;
      }
      cmd =
        "set " +
        editor.ecell.coord +
        " formula sum(" +
        SocialCalc.crToCoord(col, row) +
        ":" +
        SocialCalc.crToCoord(col, editor.ecell.row - 1) +
        ")";
    }
  }

  editor.EditorScheduleSheetCommands(cmd, true, false);
};

// SocialCalc.SpreadsheetControlCellIsHidden(spreadsheet, cr)
//
// Shared hidden-row/hidden-col predicate used by Find and Replace so both
// features skip exactly the same cells.
//

/** @param {any} spreadsheet @param {any} cr */
SpreadsheetControlSC.SpreadsheetControlCellIsHidden = function (spreadsheet: any, cr: any) {
  return (
    spreadsheet.sheet.rowattribs.hide[cr.row] === "yes" ||
    spreadsheet.sheet.colattribs.hide[SocialCalc.rcColname(cr.col)] === "yes"
  );
};

// SocialCalc.SpreadsheetControlEscapeRegexLiteral(text)
//
// Escapes every regex metacharacter so a literal-mode Find/Replace pattern
// is matched byte-for-byte instead of being interpreted as a regex.
//

/** @param {string} text */
SpreadsheetControlSC.SpreadsheetControlEscapeRegexLiteral = function (text: any) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

SpreadsheetControlSC.SpreadsheetControl.FindInSheet = function () {
  var searchstatus = $("#searchstatus");
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  if (!this.value.length) {
    searchstatus.text("");
    spreadsheet.sheet.search_cells = [];
    spreadsheet.sheet.selected_search_cell = undefined;
    return;
  }
  var cells = spreadsheet.sheet.cells;
  var regex = new RegExp(this.value, "im");
  var cell, cellvalue;
  var search_cells = [];
  for (var cell_id in cells) {
    cell = cells[cell_id];
    var cr = SocialCalc.coordToCr(cell_id);
    if (SpreadsheetControlSC.SpreadsheetControlCellIsHidden(spreadsheet, cr)) {
      continue;
    }
    if (cell.datatype === "c") {
      cellvalue = cell.displaystring;
    } else {
      cellvalue = String(cell.datavalue);
    }
    if (cellvalue !== undefined && cellvalue.match(regex)) {
      search_cells.push(cell_id);
    }
  }
  spreadsheet.sheet.search_cells = search_cells;
  if (search_cells.length) {
    spreadsheet.sheet.selected_search_cell = 0;
    spreadsheet.editor.MoveECell(search_cells[0]);
    searchstatus.text("1 of " + search_cells.length);
  } else {
    spreadsheet.sheet.selected_search_cell = undefined;
    searchstatus.text("No Matches");
  }
};

// SocialCalc.SpreadsheetControlReplaceCandidateCoords(spreadsheet, wholeSheet)
//
// Coordinates eligible for Find/Replace: every non-hidden cell, scoped to
// the current selected range unless wholeSheet is true or there is no
// active range (matching Excel/Sheets "search selection, else whole sheet"
// convention).
//

/** @param {any} spreadsheet @param {any} wholeSheet */
SpreadsheetControlSC.SpreadsheetControlReplaceCandidateCoords = function (
  spreadsheet: any,
  wholeSheet: any,
) {
  var editor = spreadsheet.editor;
  var cells = spreadsheet.sheet.cells;
  var useRange = !wholeSheet && editor.range && editor.range.hasrange;
  var coords = [];
  for (var cell_id in cells) {
    var cr = SocialCalc.coordToCr(cell_id);
    if (SpreadsheetControlSC.SpreadsheetControlCellIsHidden(spreadsheet, cr)) continue;
    if (useRange) {
      if (
        cr.col < editor.range.left ||
        cr.col > editor.range.right ||
        cr.row < editor.range.top ||
        cr.row > editor.range.bottom
      ) {
        continue;
      }
    }
    coords.push(cell_id);
  }
  return coords;
};

// SocialCalc.SpreadsheetControlBuildReplaceCommand(cell, coord, pattern, replaceRegex, replacement, includeFormulas)
//
// Pure (no DOM/editor access) command-string builder for one cell. Returns
// null when the cell has no match under the current mode/policy, or a
// "set coord ..." command line matching EditorSaveEdit's grammar otherwise.
// Formula-bearing cells ("f"/"c" datatype) are left untouched unless
// includeFormulas is true, in which case the match runs against the
// formula source text (without the leading "=") and the command rewrites
// the formula, never the computed value.
//

/**
 * @param {any} cell
 * @param {string} coord
 * @param {RegExp} replaceRegex
 * @param {string} replacement
 * @param {boolean} includeFormulas
 */
SpreadsheetControlSC.SpreadsheetControlBuildReplaceCommand = function (
  cell: any,
  coord: any,
  replaceRegex: any,
  replacement: any,
  includeFormulas: any,
  regexMode: any,
) {
  // In literal mode the search pattern is already escaped (see
  // EscapeRegexLiteral), but String.prototype.replace still interprets
  // "$&", "$1", "$$", etc. in the REPLACEMENT string as backreferences
  // regardless of how the pattern was built. Escape every literal "$" in
  // the replacement text so literal mode never accidentally triggers
  // regex substitution syntax; regex mode keeps native "$" semantics.
  var effectiveReplacement = regexMode ? replacement : String(replacement).replace(/\$/g, "$$$$");
  var isFormula = cell.datatype === "f" || cell.datatype === "c";
  if (isFormula) {
    if (!includeFormulas) return null;
    var oldFormula = cell.formula || "";
    replaceRegex.lastIndex = 0;
    if (!replaceRegex.test(oldFormula)) return null;
    replaceRegex.lastIndex = 0;
    var newFormula = oldFormula.replace(replaceRegex, effectiveReplacement);
    if (newFormula === oldFormula) return null;
    // "set coord formula ..." consumes the rest of the command LINE
    // verbatim (SC.ExecuteSheetCommand's "formula" attrib branch never
    // decodeFromSave's it, unlike "text"), and cmdLines are joined with
    // "\n" into one multi-command batch — an embedded newline in the
    // replaced formula would silently truncate the command or corrupt a
    // sibling replacement, so skip rather than emit a broken command.
    if (newFormula.indexOf("\n") !== -1) return null;
    return "set " + coord + " formula " + newFormula;
  }
  var oldValue = String(cell.datavalue == null ? "" : cell.datavalue);
  replaceRegex.lastIndex = 0;
  if (!replaceRegex.test(oldValue)) return null;
  replaceRegex.lastIndex = 0;
  var newValue = oldValue.replace(replaceRegex, effectiveReplacement);
  if (newValue === oldValue) return null;
  var valueinfo = SocialCalc.DetermineValueType(newValue);
  var type;
  if (valueinfo.type === "n" && newValue === valueinfo.value + "") {
    type = "value n";
  } else if (valueinfo.type.charAt(0) === "t") {
    type = "text " + valueinfo.type;
  } else {
    type = "constant " + valueinfo.type + " " + valueinfo.value;
  }
  var encoded = type.charAt(0) === "t" ? SocialCalc.encodeForSave(newValue) : newValue;
  return "set " + coord + " " + type + " " + encoded;
};

// SocialCalc.SpreadsheetControlRunReplace(all)
//
// Reads the Find/Replace toolbar inputs and executes zero or more
// replacements as exactly one undo transaction (a single
// EditorScheduleSheetCommands call). `all` selects Replace-All vs.
// Replace-One (only the currently selected search match).
//

/** @param {boolean} all */
SpreadsheetControlSC.SpreadsheetControlRunReplace = function (all: any) {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var searchInput = /** @type {any} */ ((document as any).getElementById("searchbarinput"));
  var replaceInput = /** @type {any} */ ((document as any).getElementById("replacebarinput"));
  var regexCheckbox = /** @type {any} */ ((document as any).getElementById("replaceregexinput"));
  var formulasCheckbox = /** @type {any} */ (
    (document as any).getElementById("replaceformulasinput")
  );
  var wholeSheetCheckbox = /** @type {any} */ (
    (document as any).getElementById("replacewholesheetinput")
  );
  var pattern = searchInput ? searchInput.value : "";
  if (!pattern.length) return;
  var replacement = replaceInput ? replaceInput.value : "";
  var regexMode = !!(regexCheckbox && regexCheckbox.checked);
  var includeFormulas = !!(formulasCheckbox && formulasCheckbox.checked);
  var wholeSheet = !!(wholeSheetCheckbox && wholeSheetCheckbox.checked);
  var searchPattern = regexMode
    ? pattern
    : SpreadsheetControlSC.SpreadsheetControlEscapeRegexLiteral(pattern);
  var replaceRegex;
  try {
    replaceRegex = new RegExp(searchPattern, "gi");
  } catch {
    return; // malformed regex in regex mode: no-op rather than throwing
  }
  var cells = spreadsheet.sheet.cells;
  var coords;
  if (all) {
    coords = SpreadsheetControlSC.SpreadsheetControlReplaceCandidateCoords(spreadsheet, wholeSheet);
  } else {
    // Replace-One only ever targets the currently active cell.
    coords = spreadsheet.editor && spreadsheet.editor.ecell ? [spreadsheet.editor.ecell.coord] : [];
  }
  var cmdLines = [];
  for (var i = 0; i < coords.length; i++) {
    var coord = coords[i];
    var cell = cells[coord];
    if (!cell) continue;
    var cmdLine = SpreadsheetControlSC.SpreadsheetControlBuildReplaceCommand(
      cell,
      coord,
      replaceRegex,
      replacement,
      includeFormulas,
      regexMode,
    );
    if (cmdLine) cmdLines.push(cmdLine);
    if (!all && cmdLines.length) break; // Replace-One stops at the first hit
  }
  if (!cmdLines.length) return;
  spreadsheet.editor.EditorScheduleSheetCommands(cmdLines.join("\n"), true, false);
};

SpreadsheetControlSC.SpreadsheetControl.ReplaceOne = function () {
  SpreadsheetControlSC.SpreadsheetControlRunReplace(false);
};

SpreadsheetControlSC.SpreadsheetControl.ReplaceAll = function () {
  SpreadsheetControlSC.SpreadsheetControlRunReplace(true);
};

// SocialCalc.SpreadsheetControl.FreezePanesAtSelection()
//
// Freezes rows/columns at the current selection's top-left corner (or the
// active cell, when there is no range) by issuing the existing "pane row"/
// "pane col" commands. Matches the Excel/Sheets "Freeze Panes" convention:
// everything above/left of the anchor stays fixed, everything else scrolls.
// No-ops when the anchor is A1 (nothing to freeze).
//

SpreadsheetControlSC.SpreadsheetControl.FreezePanesAtSelection = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var editor = spreadsheet.editor;
  var anchorRow, anchorCol;
  if (editor.range && editor.range.hasrange) {
    anchorRow = editor.range.top;
    anchorCol = editor.range.left;
  } else if (editor.ecell) {
    anchorRow = editor.ecell.row;
    anchorCol = editor.ecell.col;
  } else {
    return;
  }
  if (anchorRow <= 1 && anchorCol <= 1) return; // nothing to freeze at A1
  var cmd = "";
  if (anchorRow > 1) cmd += "pane row " + anchorRow + "\n";
  if (anchorCol > 1) cmd += "pane col " + anchorCol;
  editor.EditorScheduleSheetCommands(cmd.replace(/\n$/, ""), true, false);
};

// SocialCalc.SpreadsheetControl.UnfreezePanes()
//
// Collapses both row and column panes back to one, reusing the existing
// "pane row 0"/"pane col 0" collapse path already implemented in
// ExecuteSheetCommand's "pane" case.
//

SpreadsheetControlSC.SpreadsheetControl.UnfreezePanes = function () {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  spreadsheet.editor.EditorScheduleSheetCommands("pane row 0\npane col 0", true, false);
};

/** @param {0|1} direction */
SpreadsheetControlSC.SpreadsheetControl.SearchSheet = function (direction: any) {
  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var sheet = spreadsheet.sheet;
  var cells = sheet.search_cells;
  if (!cells.length) {
    return;
  }
  var selected_cell = sheet.selected_search_cell;
  if (selected_cell === (direction === 0 ? 0 : cells.length - 1)) {
    selected_cell = direction === 0 ? cells.length - 1 : 0;
  } else {
    selected_cell += direction === 0 ? -1 : 1;
  }
  var new_cell = cells[selected_cell];
  sheet.selected_search_cell = selected_cell;
  spreadsheet.editor.MoveECell(new_cell);
  /** @type {any} */ ((document as any).getElementById("searchstatus")).textContent =
    String(selected_cell + 1) + " of " + cells.length;
};

SpreadsheetControlSC.SpreadsheetControl.SearchUp = function () {
  SpreadsheetControlSC.SpreadsheetControl.SearchSheet(0);
};

SpreadsheetControlSC.SpreadsheetControl.SearchDown = function () {
  SpreadsheetControlSC.SpreadsheetControl.SearchSheet(1);
};

//
// TAB Routines
//

// Sort

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlSortOnclick = function (s: any, _t: any) {
  var name, i;
  var namelist = [];
  var nl = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "sortlist"));
  SocialCalc.LoadColumnChoosers(s);
  s.editor.RangeChangeCallback.sort = SocialCalc.UpdateSortRangeProposal;

  for (name in s.sheet.names) {
    namelist.push(name);
  }
  namelist.sort();
  nl.length = 0;
  nl.options[0] = new Option(SocialCalc.LocalizeString("[select range]"));
  nl.options[1] = new Option(SocialCalc.LocalizeString("Sort All"), "all");
  var n_options = nl.options.length;

  for (i = 0; i < namelist.length; i++) {
    name = namelist[i];
    nl.options[i + n_options] = new Option(name, name);
    if (name == s.sortrange) {
      nl.options[i + n_options].selected = true;
    }
  }
  if (s.sortrange == "") {
    nl.options[0].selected = true;
  }

  SocialCalc.UpdateSortRangeProposal(s.editor);
  SocialCalc.KeyboardFocus();
  return;
};

/** @param {any} _editor @param {any} _setting */
SpreadsheetControlSC.SpreadsheetControlSortSave = function (_editor: any, _setting: any) {
  // Format is:
  //    sort:sortrange:major:up/down:minor:up/down:last:up/down

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;
  var str, sele, rele;

  str = "sort:" + SocialCalc.encodeForSave(spreadsheet.sortrange) + ":";
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "majorsort"));
  rele = /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "majorsortup")
  );
  str += sele.selectedIndex + (rele.checked ? ":up" : ":down");
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "minorsort"));
  if (sele.selectedIndex > 0) {
    rele = /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + "minorsortup")
    );
    str += ":" + sele.selectedIndex + (rele.checked ? ":up" : ":down");
  } else {
    str += "::";
  }
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "lastsort"));
  if (sele.selectedIndex > 0) {
    rele = /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + "lastsortup")
    );
    str += ":" + sele.selectedIndex + (rele.checked ? ":up" : ":down");
  } else {
    str += "::";
  }
  return str + "\n";
};

/** @param {any} _editor @param {any} _setting @param {string} line @param {any} _flags */
SpreadsheetControlSC.SpreadsheetControlSortLoad = function (
  _editor: any,
  _setting: any,
  line: any,
  _flags: any,
) {
  /** @type {any} */
  var parts;
  /** @type {any} */
  var ele;
  /** @type {any} */
  var sele;

  var spreadsheet = SocialCalc.GetSpreadsheetControlObject() as any;

  parts = line.split(":");
  spreadsheet.sortrange = SocialCalc.decodeFromSave(parts[1]);
  ele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "sortbutton"));
  if (spreadsheet.sortrange) {
    ele.value = SocialCalc.LocalizeString("Sort ") + spreadsheet.sortrange;
    ele.style.visibility = "visible";
  } else {
    ele.style.visibility = "hidden";
  }
  SocialCalc.LoadColumnChoosers(spreadsheet);

  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "majorsort"));
  sele.selectedIndex = parts[2] - 0;
  /** @type {any} */ (
    (document as any).getElementById(spreadsheet.idPrefix + "majorsort" + parts[3])
  ).checked = true;
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "minorsort"));
  if (parts[4]) {
    sele.selectedIndex = parts[4] - 0;
    /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + "minorsort" + parts[5])
    ).checked = true;
  } else {
    sele.selectedIndex = 0;
    /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + "minorsortup")
    ).checked = true;
  }
  sele = /** @type {any} */ ((document as any).getElementById(spreadsheet.idPrefix + "lastsort"));
  if (parts[6]) {
    sele.selectedIndex = parts[6] - 0;
    /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + "lastsort" + parts[7])
    ).checked = true;
  } else {
    sele.selectedIndex = 0;
    /** @type {any} */ (
      (document as any).getElementById(spreadsheet.idPrefix + "lastsortup")
    ).checked = true;
  }

  return true;
};

// Comment

/** @param {any} s @param {any} t */
SpreadsheetControlSC.SpreadsheetControlCommentOnclick = function (s: any, t: any) {
  s.editor.MoveECellCallback.comment = SocialCalc.SpreadsheetControlCommentMoveECell;
  SocialCalc.SpreadsheetControlCommentDisplay(s, t);
  SocialCalc.KeyboardFocus();
  return;
};

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlCommentDisplay = function (s: any, _t: any) {
  var c = "";
  if (s.editor.ecell && s.editor.ecell.coord && s.sheet.cells[s.editor.ecell.coord]) {
    c = s.sheet.cells[s.editor.ecell.coord].comment || "";
  }
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "commenttext")).value = c;
};

/** @param {any} _editor */
SpreadsheetControlSC.SpreadsheetControlCommentMoveECell = function (_editor: any) {
  SocialCalc.SpreadsheetControlCommentDisplay(
    SocialCalc.GetSpreadsheetControlObject() as any,
    "comment",
  );
};

SpreadsheetControlSC.SpreadsheetControlCommentSet = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  s.ExecuteCommand(
    "set %C comment " +
      SocialCalc.encodeForSave(
        /** @type {any} */ ((document as any).getElementById(s.idPrefix + "commenttext")).value,
      ),
  );
  var cell = SocialCalc.GetEditorCellElement(
    s.editor,
    s.editor.ecell.row,
    s.editor.ecell.col,
  ) as any;
  if (!s.editor.ECellReadonly()) {
    cell.element.title = /** @type {any} */ (
      (document as any).getElementById(s.idPrefix + "commenttext")
    ).value;
    s.editor.UpdateCellCSS(cell, s.editor.ecell.row, s.editor.ecell.col);
  }
  SocialCalc.KeyboardFocus();
};

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlCommentOnunclick = function (s: any, _t: any) {
  delete s.editor.MoveECellCallback.comment;
};

// Names

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlNamesOnclick = function (s: any, _t: any) {
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesname")).value = "";
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesdesc")).value = "";
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesvalue")).value = "";
  s.editor.RangeChangeCallback.names = SocialCalc.SpreadsheetControlNamesRangeChange;
  s.editor.MoveECellCallback.names = SocialCalc.SpreadsheetControlNamesRangeChange;
  SocialCalc.SpreadsheetControlNamesRangeChange(s.editor);
  SocialCalc.SpreadsheetControlNamesFillNameList();
  SocialCalc.SpreadsheetControlNamesChangedName();
};

SpreadsheetControlSC.SpreadsheetControlNamesFillNameList = function () {
  var SCLoc = SocialCalc.LocalizeString;
  var name, i;
  var namelist = [];
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var nl = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "nameslist"));
  var currentname = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "namesname")
  ).value
    .toUpperCase()
    .replace(/[^A-Z0-9_.]/g, "");
  for (name in s.sheet.names) {
    namelist.push(name);
  }
  namelist.sort();
  nl.length = 0;
  if (namelist.length > 0) {
    nl.options[0] = new Option(SCLoc("[New]"));
  } else {
    nl.options[0] = new Option(SCLoc("[None]"));
  }
  for (i = 0; i < namelist.length; i++) {
    name = namelist[i];
    nl.options[i + 1] = new Option(name, name);
    if (name == currentname) {
      nl.options[i + 1].selected = true;
    }
  }
  if (currentname == "") {
    nl.options[0].selected = true;
  }
};

SpreadsheetControlSC.SpreadsheetControlNamesChangedName = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var nl = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "nameslist"));
  var name = nl.options[nl.selectedIndex].value;
  if (s.sheet.names[name]) {
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesname")).value = name;
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesdesc")).value =
      s.sheet.names[name].desc || "";
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesvalue")).value =
      s.sheet.names[name].definition || "";
  } else {
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesname")).value = "";
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesdesc")).value = "";
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesvalue")).value = "";
  }
};

/** @param {any} editor */
SpreadsheetControlSC.SpreadsheetControlNamesRangeChange = function (editor: any) {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var ele = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "namesrangeproposal")
  );
  if (editor.range.hasrange) {
    ele.value =
      SocialCalc.crToCoord(editor.range.left, editor.range.top) +
      ":" +
      SocialCalc.crToCoord(editor.range.right, editor.range.bottom);
  } else {
    ele.value = editor.ecell.coord;
  }
};

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlNamesOnunclick = function (s: any, _t: any) {
  delete s.editor.RangeChangeCallback.names;
  delete s.editor.MoveECellCallback.names;
};

SpreadsheetControlSC.SpreadsheetControlNamesSetValue = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesvalue")).value =
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesrangeproposal")).value;
  SocialCalc.KeyboardFocus();
};

SpreadsheetControlSC.SpreadsheetControlNamesSave = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var name = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesname")).value;
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
  if (name != "") {
    s.ExecuteCommand(
      "name define " +
        name +
        " " +
        /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesvalue")).value +
        "\n" +
        "name desc " +
        name +
        " " +
        /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesdesc")).value,
    );
  }
};

SpreadsheetControlSC.SpreadsheetControlNamesDelete = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var name = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "namesname")).value;
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
  if (name != "") {
    s.ExecuteCommand("name delete " + name);
    //      /** @type {any} */((document as any).getElementById(s.idPrefix+"namesname")).value = "";
    //      /** @type {any} */((document as any).getElementById(s.idPrefix+"namesvalue")).value = "";
    //      /** @type {any} */((document as any).getElementById(s.idPrefix+"namesdesc")).value = "";
    //      SocialCalc.SpreadsheetControlNamesFillNameList();
  }
  SocialCalc.KeyboardFocus();
};

/** @param {any} selectEle @param {string} value */
SpreadsheetControlSC.SelectOptionByValue = function (selectEle: any, value: any) {
  for (var i = 0; i < selectEle.options.length; i++) {
    var match = selectEle.options[i].value == value;
    selectEle.options[i].selected = match;
    if (match) selectEle.selectedIndex = i;
  }
};

// Conditional Formatting

/** @param {any} _s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlCondFmtOnclick = function (_s: any, _t: any) {
  SocialCalc.SpreadsheetControlCondFmtFillList();
  SocialCalc.SpreadsheetControlCondFmtChangedRule();
};

/** @param {any} _s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlCondFmtOnunclick = function (_s: any, _t: any) {};

SpreadsheetControlSC.SpreadsheetControlCondFmtFillList = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var list = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "condfmtlist"));
  // Defensive: the real HTML template seeds a "[New Rule]" placeholder
  // option, but a select's .options array is not guaranteed populated at
  // every call site (e.g. before the tab's own onclick has ever run).
  var selectedId = list.options[list.selectedIndex] ? list.options[list.selectedIndex].value : "";
  var rules = s.sheet.condfmtRules;
  list.length = 0;
  list.options[0] = new Option(SocialCalc.LocalizeString("[New Rule]"), "");
  list.selectedIndex = 0;
  for (var i = 0; i < rules.length; i++) {
    list.options[i + 1] = new Option(
      i + 1 + ": " + rules[i].range + " (" + rules[i].type + ")",
      rules[i].id + "",
    );
    if (rules[i].id + "" == selectedId) {
      list.options[i + 1].selected = true;
      list.selectedIndex = i + 1;
    }
  }
  if (selectedId == "") {
    list.options[0].selected = true;
    list.selectedIndex = 0;
  }
};

SpreadsheetControlSC.SpreadsheetControlCondFmtChangedRule = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = s.idPrefix;
  var list = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  var id = list.options[list.selectedIndex] ? list.options[list.selectedIndex].value : "";
  var rule = null;
  for (var i = 0; i < s.sheet.condfmtRules.length; i++) {
    if (s.sheet.condfmtRules[i].id + "" == id) {
      rule = s.sheet.condfmtRules[i];
      break;
    }
  }
  var set = function (fieldId: string, value: string) {
    /** @type {any} */ ((document as any).getElementById(idp + fieldId)).value = value;
  };
  var setChecked = function (fieldId: string, checked: boolean) {
    /** @type {any} */ ((document as any).getElementById(idp + fieldId)).checked = checked;
  };
  if (rule) {
    set("condfmtrange", rule.range);
    set("condfmttype", rule.type);
    set("condfmtop", rule.op);
    set("condfmtvalue1", rule.type == "formula" ? rule.formula : rule.value1);
    set("condfmtvalue2", rule.value2);
    set("condfmtcolor", rule.style.color ? s.sheet.colors[rule.style.color] : "");
    set("condfmtbgcolor", rule.style.bgcolor ? s.sheet.colors[rule.style.bgcolor] : "");
    set("condfmtfont", rule.style.font ? s.sheet.fonts[rule.style.font] : "");
    setChecked("condfmtstop", !!rule.stopIfTrue);
  } else {
    set("condfmtrange", s.editor && s.editor.ecell ? s.editor.ecell.coord : "A1");
    set("condfmttype", "cellis");
    set("condfmtop", "gt");
    set("condfmtvalue1", "");
    set("condfmtvalue2", "");
    set("condfmtcolor", "");
    set("condfmtbgcolor", "");
    set("condfmtfont", "");
    setChecked("condfmtstop", false);
  }
};

SpreadsheetControlSC.SpreadsheetControlCondFmtSave = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = s.idPrefix;
  var get = function (fieldId: string) {
    return /** @type {any} */ ((document as any).getElementById(idp + fieldId)).value;
  };
  var getChecked = function (fieldId: string) {
    return /** @type {any} */ ((document as any).getElementById(idp + fieldId)).checked;
  };
  var range = get("condfmtrange");
  var type = get("condfmttype");
  if (range == "" || type == "") return;
  // ParseRange never throws (it clamps garbage input to NaN/0 coords
  // instead), so a malformed range must be caught by validating the
  // parsed bounds are real positive coordinates, not by try/catch.
  var parsedRange = SocialCalc.ParseRange(range);
  if (
    !(parsedRange.cr1.col > 0) ||
    !(parsedRange.cr1.row > 0) ||
    !(parsedRange.cr2.col > 0) ||
    !(parsedRange.cr2.row > 0)
  ) {
    alert(SocialCalc.LocalizeString("Invalid range: ") + range);
    return;
  }
  var op = get("condfmtop");
  var value1 = type == "formula" ? "" : get("condfmtvalue1");
  var value2 = get("condfmtvalue2");
  var formula = type == "formula" ? get("condfmtvalue1") : "";
  var stopIfTrue = getChecked("condfmtstop") ? "1" : "0";
  // Colors/fonts are only ever stored as validated sheet-palette indices
  // (GetStyleNum), never raw CSS: identical policy to every other cell
  // style attribute (color/bgcolor/font) set via the Format tab.
  var colorText = get("condfmtcolor");
  var bgcolorText = get("condfmtbgcolor");
  var fontText = get("condfmtfont");
  var color = colorText ? s.sheet.GetStyleNum("color", colorText) : 0;
  var bgcolor = bgcolorText ? s.sheet.GetStyleNum("color", bgcolorText) : 0;
  var font = fontText ? s.sheet.GetStyleNum("font", fontText) : 0;

  var fields = [
    range,
    type,
    op,
    value1,
    value2,
    formula,
    stopIfTrue,
    font,
    color,
    bgcolor,
    0,
    0,
    0,
    0,
  ].join("\t");

  var list = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  var id = list.options[list.selectedIndex] ? list.options[list.selectedIndex].value : "";
  var cmd;
  if (id) {
    cmd = "condfmt update " + id + " " + fields;
  } else {
    id = s.sheet.condfmtNextId;
    cmd = "condfmt add " + id + " " + fields;
  }
  s.ExecuteCommand(cmd);
  SocialCalc.SpreadsheetControlCondFmtFillList();
  var newlist = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  SocialCalc.SelectOptionByValue(newlist, id + "");
  SocialCalc.SpreadsheetControlCondFmtChangedRule();
};

SpreadsheetControlSC.SpreadsheetControlCondFmtDelete = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = s.idPrefix;
  var list = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  var id = list.options[list.selectedIndex] ? list.options[list.selectedIndex].value : "";
  if (id) {
    s.ExecuteCommand("condfmt delete " + id);
  }
  SocialCalc.SpreadsheetControlCondFmtFillList();
  var newlist = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  SocialCalc.SelectOptionByValue(newlist, "");
  SocialCalc.SpreadsheetControlCondFmtChangedRule();
};

/** @param {string} direction */
SpreadsheetControlSC.SpreadsheetControlCondFmtMove = function (direction: any) {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var idp = s.idPrefix;
  var list = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  var id = list.options[list.selectedIndex] ? list.options[list.selectedIndex].value : "";
  if (!id) return;
  s.ExecuteCommand("condfmt move " + id + " " + direction);
  SocialCalc.SpreadsheetControlCondFmtFillList();
  var newlist = /** @type {any} */ ((document as any).getElementById(idp + "condfmtlist"));
  SocialCalc.SelectOptionByValue(newlist, id);
  SocialCalc.SpreadsheetControlCondFmtChangedRule();
};

// Pivot tables

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlPivotOnclick = function (s: any, _t: any) {
  s = SocialCalc.GetSpreadsheetControlObject() as any;
  s.editor.RangeChangeCallback.pivot = SocialCalc.SpreadsheetControlPivotRangeChange;
  s.editor.MoveECellCallback.pivot = SocialCalc.SpreadsheetControlPivotRangeChange;
  SocialCalc.SpreadsheetControlPivotRangeChange(s.editor);
  SocialCalc.SpreadsheetControlPivotFillList();
  SocialCalc.SpreadsheetControlPivotChangedSelection();
};

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlPivotOnunclick = function (s: any, _t: any) {
  delete s.editor.RangeChangeCallback.pivot;
  delete s.editor.MoveECellCallback.pivot;
};

/** @param {any} editor */
SpreadsheetControlSC.SpreadsheetControlPivotRangeChange = function (editor: any) {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var anchorEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "pivotanchorproposal")
  );
  var sourceEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "pivotsourceproposal")
  );
  var coord;
  var range;
  if (editor.range.hasrange) {
    coord = SocialCalc.crToCoord(editor.range.left, editor.range.top);
    range =
      SocialCalc.crToCoord(editor.range.left, editor.range.top) +
      ":" +
      SocialCalc.crToCoord(editor.range.right, editor.range.bottom);
  } else {
    coord = editor.ecell.coord;
    range = editor.ecell.coord;
  }
  anchorEle.value = coord;
  sourceEle.value = range;
};

SpreadsheetControlSC.SpreadsheetControlPivotSetAnchor = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotanchor")).value =
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotanchorproposal")).value;
  SocialCalc.KeyboardFocus();
};

SpreadsheetControlSC.SpreadsheetControlPivotSetSource = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotsource")).value =
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotsourceproposal")).value;
  SocialCalc.KeyboardFocus();
};

SpreadsheetControlSC.SpreadsheetControlPivotFillList = function () {
  var SCLoc = SocialCalc.LocalizeString;
  var anchor, i;
  var anchorlist: string[] = [];
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var nl = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotlist"));
  var currentanchor = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "pivotanchor")
  ).value.toUpperCase();
  for (anchor in s.sheet.pivots || {}) {
    anchorlist.push(anchor);
  }
  anchorlist.sort();
  nl.length = 0;
  nl.options[0] = new Option(anchorlist.length > 0 ? SCLoc("[New]") : SCLoc("[None]"));
  for (i = 0; i < anchorlist.length; i++) {
    anchor = anchorlist[i];
    nl.options[i + 1] = new Option(anchor, anchor);
    if (anchor == currentanchor) nl.options[i + 1].selected = true;
  }
  if (currentanchor == "") nl.options[0].selected = true;
};

SpreadsheetControlSC.SpreadsheetControlPivotChangedSelection = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var nl = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotlist"));
  var anchor = nl.options[nl.selectedIndex] ? nl.options[nl.selectedIndex].value : "";
  var def = (s.sheet.pivots || {})[anchor];
  var setval = function (id: string, value: string) {
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + id)).value = value;
  };
  var setchecked = function (id: string, value: boolean) {
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + id)).checked = value;
  };
  if (def) {
    setval("pivotanchor", anchor);
    setval("pivotsource", def.source || "");
    setval("pivotrowfields", (def.rowFields || []).join(","));
    setval("pivotcolfields", (def.colFields || []).join(","));
    var vf = (def.valueFields || [])[0] || { field: "", agg: "sum" };
    setval("pivotvaluefield", vf.field || "");
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "pivotaggregation")).value =
      vf.agg || "sum";
    setval(
      "pivotfilter",
      (def.filters || [])
        .map(function (f: any) {
          return f.field + "=" + f.values.join(",");
        })
        .join(";"),
    );
    setchecked("pivotsubtotals", !!def.showSubtotals);
    setchecked("pivotrowtotals", !!def.showRowTotals);
    setchecked("pivotcoltotals", !!def.showColTotals);
  } else {
    setval("pivotanchor", "");
    setval("pivotrowfields", "");
    setval("pivotcolfields", "");
    setval("pivotvaluefield", "");
    setval("pivotfilter", "");
    setchecked("pivotsubtotals", false);
    setchecked("pivotrowtotals", false);
    setchecked("pivotcoltotals", false);
  }
};

/** Reads the pivot tab form fields into a SocialCalc.PivotDefinition-shaped object. */
SpreadsheetControlSC.SpreadsheetControlPivotReadForm = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var getval = function (id: string) {
    return /** @type {any} */ ((document as any).getElementById(s.idPrefix + id)).value;
  };
  var splitFields = function (str: string) {
    return str
      .split(",")
      .map(function (v: string) {
        return v.trim();
      })
      .filter(function (v: string) {
        return v.length > 0;
      });
  };
  var filterText = getval("pivotfilter").trim();
  var filters = filterText
    ? filterText.split(";").map(function (clause: string) {
        var eq = clause.indexOf("=");
        return {
          field: clause.substring(0, eq).trim(),
          values: clause
            .substring(eq + 1)
            .split(",")
            .map(function (v: string) {
              return v.trim();
            }),
        };
      })
    : [];
  return {
    anchor: getval("pivotanchor").toUpperCase(),
    definition: {
      source: getval("pivotsource"),
      rowFields: splitFields(getval("pivotrowfields")),
      colFields: splitFields(getval("pivotcolfields")),
      valueFields: [
        {
          field: getval("pivotvaluefield"),
          agg: /** @type {any} */ (
            (document as any).getElementById(s.idPrefix + "pivotaggregation")
          ).value,
        },
      ],
      filters: filters,
      showSubtotals: /** @type {any} */ (
        (document as any).getElementById(s.idPrefix + "pivotsubtotals")
      ).checked,
      showRowTotals: /** @type {any} */ (
        (document as any).getElementById(s.idPrefix + "pivotrowtotals")
      ).checked,
      showColTotals: /** @type {any} */ (
        (document as any).getElementById(s.idPrefix + "pivotcoltotals")
      ).checked,
    },
  };
};

SpreadsheetControlSC.SpreadsheetControlPivotSave = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var form = SocialCalc.SpreadsheetControlPivotReadForm();
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
  if (!form.anchor) return;
  s.ExecuteCommand(
    "definepivot " + form.anchor + " " + SocialCalc.encodeForSave(JSON.stringify(form.definition)),
  );
};

SpreadsheetControlSC.SpreadsheetControlPivotRefresh = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var anchor = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "pivotanchor")
  ).value.toUpperCase();
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
  if (!anchor) return;
  s.ExecuteCommand("refreshpivot " + anchor);
};

SpreadsheetControlSC.SpreadsheetControlPivotDelete = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var anchor = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "pivotanchor")
  ).value.toUpperCase();
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
  if (!anchor) return;
  s.ExecuteCommand("deletepivot " + anchor);
};

// Clipboard

/** @param {any} s @param {any} _t */
SpreadsheetControlSC.SpreadsheetControlClipboardOnclick = function (s: any, _t: any) {
  s = SocialCalc.GetSpreadsheetControlObject() as any;
  var clipele = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "clipboardtext"));
  /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "clipboardformat-tab")
  ).checked = true;

  try {
    clipele.value = SocialCalc.ConvertSaveToOtherFormat(
      SpreadsheetControlSC.Clipboard.clipboard,
      "tab",
    );
  } catch (err) {
    console.error(err);
  }

  return;
};

/** @param {string} which */
SpreadsheetControlSC.SpreadsheetControlClipboardFormat = function (which: any) {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var clipele = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "clipboardtext"));
  clipele.value = SocialCalc.ConvertSaveToOtherFormat(
    SpreadsheetControlSC.Clipboard.clipboard,
    which,
  );
};

SpreadsheetControlSC.SpreadsheetControlClipboardLoad = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var savetype = "tab";
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
  if (
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "clipboardformat-csv"))
      .checked
  ) {
    savetype = "csv";
  } else if (
    /** @type {any} */ ((document as any).getElementById(s.idPrefix + "clipboardformat-scsave"))
      .checked
  ) {
    savetype = "scsave";
  }
  // control+v ignores ignore windows clipboard - see ctrlkeyFunction(editor, charname)
  s.editor.pastescclipboard = true;
  s.editor.EditorScheduleSheetCommands(
    "loadclipboard " +
      SocialCalc.encodeForSave(
        SocialCalc.ConvertOtherFormatToSave(
          /** @type {any} */ ((document as any).getElementById(s.idPrefix + "clipboardtext")).value,
          savetype,
        ),
      ),
    true,
    false,
  );
};

SpreadsheetControlSC.SpreadsheetControlClipboardClear = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var clipele = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "clipboardtext"));
  clipele.value = "";
  s.editor.EditorScheduleSheetCommands("clearclipboard", true, false);
  clipele.focus();
};

SpreadsheetControlSC.SpreadsheetControlClipboardExport = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  if (s.ExportCallback) {
    s.ExportCallback(s);
  }
  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();
};

// Settings

/** @param {string} target */
SpreadsheetControlSC.SpreadsheetControlSettingsSwitch = function (target: any) {
  SocialCalc.SettingControlReset();
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var sheettable = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "sheetsettingstable")
  );
  var celltable = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "cellsettingstable")
  );
  var sheettoolbar = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "sheetsettingstoolbar")
  );
  var celltoolbar = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "cellsettingstoolbar")
  );
  if (target == "sheet") {
    sheettable.style.display = "block";
    celltable.style.display = "none";
    sheettoolbar.style.display = "block";
    celltoolbar.style.display = "none";
    SocialCalc.SettingsControlSetCurrentPanel(s.views.settings.values.sheetspanel);
  } else {
    sheettable.style.display = "none";
    celltable.style.display = "block";
    sheettoolbar.style.display = "none";
    celltoolbar.style.display = "block";
    SocialCalc.SettingsControlSetCurrentPanel(s.views.settings.values.cellspanel);
  }
};

/** @param {string} target */
SpreadsheetControlSC.SettingsControlSave = function (target: any) {
  var range, cmdstr;
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var sc = SocialCalc.SettingsControls;
  var panelobj = sc.CurrentPanel;
  var attribs = SocialCalc.SettingsControlUnloadPanel(panelobj);

  SocialCalc.SetTab(s.tabs[0].name); // return to first tab
  SocialCalc.KeyboardFocus();

  if (target == "sheet") {
    cmdstr = s.sheet.DecodeSheetAttributes(attribs);
  } else if (target == "cell") {
    if (s.editor.range.hasrange) {
      range =
        SocialCalc.crToCoord(s.editor.range.left, s.editor.range.top) +
        ":" +
        SocialCalc.crToCoord(s.editor.range.right, s.editor.range.bottom);
    }
    cmdstr = s.sheet.DecodeCellAttributes(s.editor.ecell.coord, attribs, range);
  } else {
    // Cancel
  }
  if (cmdstr) {
    s.editor.EditorScheduleSheetCommands(cmdstr, true, false);
  }
};

///////////////////////
//
// PRINT SETUP
//
// Minimal host-facing print setup: a plain form (not the Popup-based
// SettingsControls machinery) that reads/writes the printarea,
// printrepeatrows, printrepeatcols, printorientation, and printscale sheet
// attributes, plus a Print button that only ever calls window.print() from
// a direct user click -- never automatically.
//
///////////////////////

//
// SocialCalc.LoadPrintSetupFields(spreadsheet)
//
// Populates the Print tab's form fields from the current sheet's print
// attributes when the tab is selected.
//

/** @param {any} s */
SpreadsheetControlSC.LoadPrintSetupFields = function (s: any) {
  var attribs = s.sheet.attribs;

  var areaEle = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "print-area"));
  var repeatRowsEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "print-repeatrows")
  );
  var repeatColsEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "print-repeatcols")
  );
  var orientationEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "print-orientation")
  );
  var scaleEle = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "print-scale"));

  if (areaEle) areaEle.value = attribs.printarea || "";
  if (repeatRowsEle) repeatRowsEle.value = attribs.printrepeatrows || "";
  if (repeatColsEle) repeatColsEle.value = attribs.printrepeatcols || "";
  if (orientationEle) orientationEle.value = attribs.printorientation || "portrait";
  if (scaleEle) scaleEle.value = String(attribs.printscale || 100);
};

//
// SocialCalc.ApplyPrintSetup()
//
// Reads the Print tab's form fields and issues "set sheet print..." commands
// (undo-able, save/load round-trippable) for any changed attribute.
//

SpreadsheetControlSC.ApplyPrintSetup = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  var attribs = s.sheet.attribs;
  var cmds: string[] = [];

  var areaEle = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "print-area"));
  var repeatRowsEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "print-repeatrows")
  );
  var repeatColsEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "print-repeatcols")
  );
  var orientationEle = /** @type {any} */ (
    (document as any).getElementById(s.idPrefix + "print-orientation")
  );
  var scaleEle = /** @type {any} */ ((document as any).getElementById(s.idPrefix + "print-scale"));

  var area = areaEle ? areaEle.value.trim() : "";
  var repeatRows = repeatRowsEle ? repeatRowsEle.value.trim() : "";
  var repeatCols = repeatColsEle ? repeatColsEle.value.trim() : "";
  var orientation = orientationEle ? orientationEle.value : "portrait";
  var scale = scaleEle ? scaleEle.value.trim() - 0 : 100;

  if (area != (attribs.printarea || "")) cmds.push("set sheet printarea " + area);
  if (repeatRows != (attribs.printrepeatrows || ""))
    cmds.push("set sheet printrepeatrows " + repeatRows);
  if (repeatCols != (attribs.printrepeatcols || ""))
    cmds.push("set sheet printrepeatcols " + repeatCols);
  if (orientation != (attribs.printorientation || "portrait"))
    cmds.push("set sheet printorientation " + orientation);
  if (scale != (attribs.printscale || 100)) cmds.push("set sheet printscale " + scale);

  if (cmds.length) {
    s.editor.EditorScheduleSheetCommands(cmds.join("\n"), true, false);
  }
};

//
// SocialCalc.PreparePrintArea(spreadsheet)
//
// Applies the sheet's print attributes to the rendered grid immediately
// before printing:
//
//  - printarea: cells (by aria-rowindex/aria-colindex, set by RenderCell)
//    outside the parsed range get the "sc-print-hide" class, which
//    @media print's `.sc-print-area .sc-print-hide { display: none }` rule
//    removes from the printed page. With no printarea, nothing is hidden
//    and the whole sheet prints.
//  - printrepeatrows / printrepeatcols: the matching header row(s) (from
//    RenderColHeaders, role="row") and header cells (role="rowheader") get
//    "sc-print-repeat-row" / "sc-print-repeat-col", which CSS renders with
//    `display: table-header-group` so the browser repeats them per page.
//  - printorientation / printmargins / printscale: emitted as an injected
//    `@page` rule (id "sc-print-page-style") rather than an element style,
//    since orientation/margins are page-box properties, not element ones.
//
// The grid itself always carries the "sc-print-area" class so
// `body * { visibility: hidden }` + `.sc-print-area, .sc-print-area * {
// visibility: visible }` isolates it from surrounding editor chrome.
//

/** @param {any} s */
SpreadsheetControlSC.PreparePrintArea = function (s: any) {
  var fullgrid = s.editor.fullgrid;
  if (!fullgrid) return;
  var attribs = s.sheet.attribs;

  fullgrid.className = (fullgrid.className || "").replace(/\bsc-print-area\b/g, "").trim();
  fullgrid.className = (fullgrid.className ? fullgrid.className + " " : "") + "sc-print-area";

  // printarea: hide gridcells/headers outside the parsed range.
  var printRange = attribs.printarea ? SocialCalc.ParseRange(attribs.printarea) : null;
  var rows = fullgrid.querySelectorAll('[role="row"]');
  var r;
  for (r = 0; r < rows.length; r++) {
    var rowEle = rows[r];
    var cells = rowEle.querySelectorAll(
      '[role="gridcell"],[role="columnheader"],[role="rowheader"]',
    );
    var c;
    for (c = 0; c < cells.length; c++) {
      var cellEle = cells[c];
      cellEle.className = (cellEle.className || "").replace(/\bsc-print-hide\b/g, "").trim();
      if (!printRange) continue;
      var cellRow = cellEle.getAttribute("aria-rowindex") - 0;
      var cellCol = cellEle.getAttribute("aria-colindex") - 0;
      var outsideRows = cellRow && (cellRow < printRange.cr1.row || cellRow > printRange.cr2.row);
      var outsideCols = cellCol && (cellCol < printRange.cr1.col || cellCol > printRange.cr2.col);
      if (outsideRows || outsideCols) {
        cellEle.className = (cellEle.className ? cellEle.className + " " : "") + "sc-print-hide";
      }
    }
  }

  // printrepeatrows / printrepeatcols: mark header row(s)/cell(s) to repeat.
  var repeatRowRange = attribs.printrepeatrows
    ? SocialCalc.ParseRange(
        attribs.printrepeatrows +
          (attribs.printrepeatrows.indexOf(":") < 0 ? ":" + attribs.printrepeatrows : ""),
      )
    : null;
  for (r = 0; r < rows.length; r++) {
    var repeatRowEle = rows[r];
    repeatRowEle.className = (repeatRowEle.className || "")
      .replace(/\bsc-print-repeat-row\b/g, "")
      .trim();
    if (!repeatRowRange) continue;
    var headerRowIndex = repeatRowEle.getAttribute("aria-rowindex") - 0;
    if (headerRowIndex >= repeatRowRange.cr1.row && headerRowIndex <= repeatRowRange.cr2.row) {
      repeatRowEle.className =
        (repeatRowEle.className ? repeatRowEle.className + " " : "") + "sc-print-repeat-row";
    }
  }

  var repeatColRange = attribs.printrepeatcols
    ? SocialCalc.ParseRange(
        attribs.printrepeatcols +
          (attribs.printrepeatcols.indexOf(":") < 0 ? ":" + attribs.printrepeatcols : ""),
      )
    : null;
  var headerCells = fullgrid.querySelectorAll('[role="rowheader"],[role="columnheader"]');
  for (c = 0; c < headerCells.length; c++) {
    var headerCellEle = headerCells[c];
    headerCellEle.className = (headerCellEle.className || "")
      .replace(/\bsc-print-repeat-col\b/g, "")
      .trim();
    if (!repeatColRange) continue;
    var headerColIndex = headerCellEle.getAttribute("aria-colindex") - 0;
    if (headerColIndex >= repeatColRange.cr1.col && headerColIndex <= repeatColRange.cr2.col) {
      headerCellEle.className =
        (headerCellEle.className ? headerCellEle.className + " " : "") + "sc-print-repeat-col";
    }
  }

  // printorientation / printmargins / printscale: emit as an @page rule.
  var pageStyleId = "sc-print-page-style";
  var pageStyleEle = (document as any).getElementById(pageStyleId);
  if (!pageStyleEle) {
    pageStyleEle = document.createElement("style");
    pageStyleEle.id = pageStyleId;
    document.head.appendChild(pageStyleEle);
  }
  var pageSize = attribs.printorientation == "landscape" ? "landscape" : "portrait";
  var rawMargin = typeof attribs.printmargins == "string" ? attribs.printmargins.trim() : "";
  var pageMargin =
    /^\d+(?:\.\d+)?(?:in|cm|mm|pt|px)(?:\s+\d+(?:\.\d+)?(?:in|cm|mm|pt|px)){0,3}$/i.test(rawMargin)
      ? rawMargin
      : "0.75in";
  var pageRule = "@page { size: " + pageSize + "; margin: " + pageMargin + "; }";
  var rawScale = Number(attribs.printscale);
  if (Number.isFinite(rawScale) && rawScale > 0 && rawScale != 100) {
    var clampedScale = Math.max(10, Math.min(400, rawScale));
    pageRule += " .sc-print-area { zoom: " + clampedScale / 100 + "; }";
  }
  pageStyleEle.textContent = pageRule;
};

//
// SocialCalc.TriggerPrint()
//
// The only place window.print() is called. Runs strictly inside a user
// click handler (the Print button's onclick), never on a timer, load event,
// or programmatic trigger -- so it always reflects a direct user gesture.
//

SpreadsheetControlSC.TriggerPrint = function () {
  var s = SocialCalc.GetSpreadsheetControlObject() as any;
  if (!s) return;
  SocialCalc.PreparePrintArea(s);
  if (typeof window !== "undefined" && typeof window.print === "function") {
    window.print();
  }
};

///////////////////////
//
// SAVE / LOAD ROUTINES
//
///////////////////////

//
// result = SocialCalc.SpreadsheetControlCreateSpreadsheetSave(spreadsheet, otherparts)
//
// Saves the spreadsheet's sheet data, editor settings, and audit trail (redo stack).
// The serialized data strings are concatenated together in multi-part MIME format.
// The first part lists the types of the subsequent parts (e.g., "sheet", "editor", and "audit")
// in this format:
//   # comments
//   version:1.0
//   part:type1
//   part:type2
//   ...
//
// If otherparts is non-null, it is an object with:
//   partname1: "part contents - should end with \n",
//   partname2: "part contents - should end with \n"
//

/** @param {any} spreadsheet @param {{[k: string]: string}} [otherparts] */
SpreadsheetControlSC.SpreadsheetControlCreateSpreadsheetSave = function (
  spreadsheet: any,
  otherparts: any,
) {
  var result;

  var otherpartsstr = "";
  var otherpartsnames = "";
  var partname, extranl;

  if (otherparts) {
    for (partname in otherparts) {
      // Bug fix: original `otherparts[partname]-1` coerced the string value to NaN and
      // effectively asked for charAt(NaN), which always returned "" and forced extranl="\n".
      // Correct check is the last character of the string.
      if (otherparts[partname].charAt(otherparts[partname].length - 1) != "\n") {
        extranl = "\n";
      } else {
        extranl = "";
      }
      otherpartsstr +=
        "--" +
        spreadsheet.multipartBoundary +
        "\nContent-type: text/plain; charset=UTF-8\n\n" +
        otherparts[partname] +
        extranl;
      otherpartsnames += "part:" + partname + "\n";
    }
  }

  result =
    "socialcalc:version:1.0\n" +
    "MIME-Version: 1.0\nContent-Type: multipart/mixed; boundary=" +
    spreadsheet.multipartBoundary +
    "\n" +
    "--" +
    spreadsheet.multipartBoundary +
    "\nContent-type: text/plain; charset=UTF-8\n\n" +
    "# SocialCalc Spreadsheet Control Save\nversion:1.0\npart:sheet\npart:edit\npart:audit\n" +
    otherpartsnames +
    "--" +
    spreadsheet.multipartBoundary +
    "\nContent-type: text/plain; charset=UTF-8\n\n" +
    spreadsheet.CreateSheetSave() +
    "--" +
    spreadsheet.multipartBoundary +
    "\nContent-type: text/plain; charset=UTF-8\n\n" +
    spreadsheet.editor.SaveEditorSettings() +
    "--" +
    spreadsheet.multipartBoundary +
    "\nContent-type: text/plain; charset=UTF-8\n\n" +
    spreadsheet.sheet.CreateAuditString() +
    otherpartsstr +
    "--" +
    spreadsheet.multipartBoundary +
    "--\n";

  return result;
};

//
// parts = SocialCalc.SpreadsheetControlDecodeSpreadsheetSave(spreadsheet, str)
//
// Separates the parts from a spreadsheet save string, returning an object with the sub-strings.
//
//    {type1: {start: startpos, end: endpos}, type2:...}
//

/** @param {any} spreadsheet @param {string} str */
SpreadsheetControlSC.SpreadsheetControlDecodeSpreadsheetSave = function (
  spreadsheet: any,
  str: any,
) {
  var pos1,
    mpregex,
    searchinfo,
    boundary,
    boundaryregex,
    blanklineregex,
    start,
    ending,
    lines,
    i,
    line,
    p,
    pnum;
  /** @type {{[k: string]: {start: number; end: number}}} */
  var parts: any = {};
  var partlist = [];

  pos1 = str.search(/^MIME-Version:\s1\.0/im);
  if (pos1 < 0) return parts;

  mpregex = /^Content-Type:\s*multipart\/mixed;\s*boundary=(\S+)/gim;
  mpregex.lastIndex = pos1;

  searchinfo = mpregex.exec(str);
  // Bug fix: original checked `mpregex.lastIndex <= 0` which is the regex state, not the
  // match result. Check `searchinfo` directly so we don't dereference a null match on miss.
  if (!searchinfo || mpregex.lastIndex <= 0) return parts;
  boundary = searchinfo[1];

  boundaryregex = new RegExp("^--" + boundary + "(?:\r\n|\n)", "mg");
  boundaryregex.lastIndex = mpregex.lastIndex;

  searchinfo = boundaryregex.exec(str); // find header top boundary
  blanklineregex = /(?:\r\n|\n)(?:\r\n|\n)/gm;
  blanklineregex.lastIndex = boundaryregex.lastIndex;
  searchinfo = blanklineregex.exec(str); // skip to after blank line
  if (!searchinfo) return parts;
  start = blanklineregex.lastIndex;
  boundaryregex.lastIndex = start;
  searchinfo = boundaryregex.exec(str); // find end of header
  if (!searchinfo) return parts;
  ending = searchinfo.index;

  lines = str.substring(start, ending).split(/\r\n|\n/); // get header as lines
  for (i = 0; i < lines.length; i++) {
    line = lines[i];
    p = line.split(":");
    switch (p[0]) {
      case "version":
        break;
      case "part":
        partlist.push(p[1]);
        break;
    }
  }

  for (pnum = 0; pnum < partlist.length; pnum++) {
    // get each part
    blanklineregex.lastIndex = ending;
    searchinfo = blanklineregex.exec(str); // find blank line ending mime-part header
    if (!searchinfo) return parts;
    start = blanklineregex.lastIndex;
    if (pnum == partlist.length - 1) {
      // last one has different boundary
      boundaryregex = new RegExp("^--" + boundary + "--$", "mg");
    }
    boundaryregex.lastIndex = start;
    searchinfo = boundaryregex.exec(str); // find ending boundary
    if (!searchinfo) return parts;
    ending = searchinfo.index;
    parts[partlist[pnum]] = { start: start, end: ending }; // return position within full string
  }

  return parts;
};

/*
 * SettingsControls
 *
 * Each settings panel has an object in the following form:
 *
 *    {ctrl-name1: {setting: setting-nameA, type: ctrl-type, id: id-component},
 *     ctrl-name2: {setting: setting-nameB, type: ctrl-type, id: id-component, initialdata: optional-initialdata-override},
 *     ...}
 *
 * The ctrl-types are names that correspond to:
 *
 *    SpreadsheetControlSC.SettingsControls.Controls = {
 *       ctrl-type1: {
 *          SetValue: function(panel-obj, ctrl-name, {def: true/false, val: value}) {...;},
 *          ColorValues: if true, Onchanged converts between hex and RGB
 *          GetValue: function(panel-obj, ctrl-name) {...return {def: true/false, val: value};},
 *          Initialize: function(panel-obj, ctrl-name) {...;}, // used to fill dropdowns, etc.
 *          InitialData: control-dependent, // used by Initialize (if no panel ctrlname.initialdata)
 *          OnReset: function(ctrl-name) {...;}, // called to put down popups, etc.
 *          ChangedCallback: function(ctrl-name) {...;} // if not null, called by control when user changes value
 *       }
 *
 */

SpreadsheetControlSC.SettingsControls = {
  Controls: {},
  CurrentPanel: null, // panel object to search on events
};

//
// SocialCalc.SettingsControlSetCurrentPanel(panel-object)
//

/** @param {any} panelobj */
SpreadsheetControlSC.SettingsControlSetCurrentPanel = function (panelobj: any) {
  SpreadsheetControlSC.SettingsControls.CurrentPanel = panelobj;

  SpreadsheetControlSC.SettingsControls.PopupChangeCallback({ panelobj: panelobj }, "", null);
};

//
// SocialCalc.SettingsControlInitializePanel(panel-object)
//

/** @param {any} panelobj */
SpreadsheetControlSC.SettingsControlInitializePanel = function (panelobj: any) {
  var ctrlname, ctrl;
  var sc = SocialCalc.SettingsControls;

  for (ctrlname in panelobj) {
    if (ctrlname == "name") continue;
    ctrl = sc.Controls[panelobj[ctrlname].type];
    if (ctrl && ctrl.Initialize) ctrl.Initialize(panelobj, ctrlname);
  }
};

//
// SocialCalc.SettingsControlLoadPanel(panel-object, attribs)
//

/** @param {any} panelobj @param {{[k: string]: any}} attribs */
SpreadsheetControlSC.SettingsControlLoadPanel = function (panelobj: any, attribs: any) {
  var ctrlname, ctrl;
  var sc = SocialCalc.SettingsControls;

  for (ctrlname in panelobj) {
    if (ctrlname == "name") continue;
    ctrl = sc.Controls[panelobj[ctrlname].type];
    if (ctrl && ctrl.SetValue)
      ctrl.SetValue(panelobj, ctrlname, attribs[panelobj[ctrlname].setting]);
  }
};

//
// attribs = SocialCalc.SettingsControlUnloadPanel(panel-object)
//

/** @param {any} panelobj */
SpreadsheetControlSC.SettingsControlUnloadPanel = function (panelobj: any) {
  var ctrlname, ctrl;
  var sc = SocialCalc.SettingsControls;
  var attribs: any = {};

  for (ctrlname in panelobj) {
    if (ctrlname == "name") continue;
    ctrl = sc.Controls[panelobj[ctrlname].type];
    if (ctrl && ctrl.GetValue)
      attribs[panelobj[ctrlname].setting] = ctrl.GetValue(panelobj, ctrlname);
  }

  return attribs;
};

//
// SpreadsheetControlSC.SettingsControls.PopupChangeCallback
//

/** @param {any} attribs @param {any} _id @param {any} _value */
SpreadsheetControlSC.SettingsControls.PopupChangeCallback = function (
  attribs: any,
  _id: any,
  _value: any,
) {
  var sc = SocialCalc.Constants;

  var ele = /** @type {any} */ ((document as any).getElementById("sample-text"));

  if (!ele || !attribs || !attribs.panelobj) return;

  var idPrefix = (SocialCalc.CurrentSpreadsheetControlObject as any).idPrefix;

  var c = attribs.panelobj.name == "cell" ? "c" : "";

  var v, a, parts, str1, str2;

  parts =
    sc.defaultCellLayout.match(/^padding.(\S+) (\S+) (\S+) (\S+).vertical.align.(\S+);$/) || [];
  var cv: any = {
    color: ["textcolor"],
    backgroundColor: ["bgcolor", "#FFF"],
    fontSize: ["fontsize", sc.defaultCellFontSize],
    fontFamily: ["fontfamily"],
    paddingTop: ["padtop", parts[1]],
    paddingRight: ["padright", parts[2]],
    paddingBottom: ["padbottom", parts[3]],
    paddingLeft: ["padleft", parts[4]],
    verticalAlign: ["alignvert", parts[5]],
  };

  for (a in cv) {
    v = SpreadsheetControlSC.Popup.GetValue(idPrefix + c + cv[a][0]) || cv[a][1] || "";
    ele.style[a] = v;
  }

  if (c == "c") {
    cv = { borderTop: "cbt", borderRight: "cbr", borderBottom: "cbb", borderLeft: "cbl" };
    for (a in cv) {
      v = SpreadsheetControlSC.SettingsControls.BorderSideGetValue(attribs.panelobj, cv[a]);
      ele.style[a] = v ? v.val || "" : "";
    }
    v = SpreadsheetControlSC.Popup.GetValue(idPrefix + "calignhoriz");
    ele.style.textAlign = v || "left";
    ele.childNodes[1].style.textAlign = v || "right";
  } else {
    ele.style.border = "";
    v = SpreadsheetControlSC.Popup.GetValue(idPrefix + "textalignhoriz");
    ele.style.textAlign = v || "left";
    v = SpreadsheetControlSC.Popup.GetValue(idPrefix + "numberalignhoriz");
    ele.childNodes[1].style.textAlign = v || "right";
  }

  v = SpreadsheetControlSC.Popup.GetValue(idPrefix + c + "fontlook");
  parts = v ? v.match(/^(\S+) (\S+)$/) || [] : [];
  ele.style.fontStyle = parts[1] || "";
  ele.style.fontWeight = parts[2] || "";

  v = SpreadsheetControlSC.Popup.GetValue(idPrefix + c + "formatnumber") || "General";
  str1 = SocialCalc.FormatNumber.formatNumberWithFormat(9.8765, v, "");
  str2 = SocialCalc.FormatNumber.formatNumberWithFormat(-1234.5, v, "");
  if (str2 != "??-???-??&nbsp;??:??:??") {
    // not bad date from negative number
    str1 += "<br>" + str2;
  }

  ele.childNodes[1].innerHTML = str1;
};

//
// PopupList Control
//

/** @param {any} panelobj @param {string} ctrlname @param {any} value */
SpreadsheetControlSC.SettingsControls.PopupListSetValue = function (
  panelobj: any,
  ctrlname: any,
  value: any,
) {
  if (!value) {
    alert(ctrlname + " no value");
    return;
  }

  var sp = SocialCalc.Popup;

  if (!value.def) {
    sp.SetValue(panelobj[ctrlname].id, value.val);
  } else {
    sp.SetValue(panelobj[ctrlname].id, "");
  }
};

//
// SpreadsheetControlSC.SettingsControls.PopupListGetValue
//

/** @param {any} panelobj @param {string} ctrlname */
SpreadsheetControlSC.SettingsControls.PopupListGetValue = function (panelobj: any, ctrlname: any) {
  var ctl = panelobj[ctrlname];
  if (!ctl) return null;

  var value = SpreadsheetControlSC.Popup.GetValue(ctl.id);
  if (value) {
    return { def: false, val: value };
  } else {
    return { def: true, val: 0 };
  }
};

//
// SpreadsheetControlSC.SettingsControls.PopupListInitialize
//

/** @param {any} panelobj @param {string} ctrlname */
SpreadsheetControlSC.SettingsControls.PopupListInitialize = function (
  panelobj: any,
  ctrlname: any,
) {
  var i, val, pos, otext;
  var sc = SocialCalc.SettingsControls;
  var initialdata =
    panelobj[ctrlname].initialdata || sc.Controls[panelobj[ctrlname].type].InitialData || "";
  initialdata = SocialCalc.LocalizeSubstrings(initialdata);
  var optionvals = initialdata.split(/\|/);

  var options = [];

  for (i = 0; i < optionvals.length; i++) {
    val = optionvals[i];
    pos = val.indexOf(":");
    otext = val.substring(0, pos);
    if (otext.indexOf("\\") != -1) {
      // escape any colons
      otext = otext.replace(/\\c/g, ":");
      otext = otext.replace(/\\b/g, "\\");
    }
    otext = SocialCalc.special_chars(otext);
    if (otext == "[custom]") {
      options[i] = {
        o: SocialCalc.Constants.s_PopupListCustom,
        v: val.substring(pos + 1),
        a: { custom: true },
      };
    } else if (otext == "[cancel]") {
      options[i] = { o: SocialCalc.Constants.s_PopupListCancel, v: "", a: { cancel: true } };
    } else if (otext == "[break]") {
      options[i] = { o: "-----", v: "", a: { skip: true } };
    } else if (otext == "[newcol]") {
      options[i] = { o: "", v: "", a: { newcol: true } };
    } else {
      options[i] = { o: otext, v: val.substring(pos + 1) };
    }
  }

  SpreadsheetControlSC.Popup.Create("List", panelobj[ctrlname].id, {});
  SpreadsheetControlSC.Popup.Initialize(panelobj[ctrlname].id, {
    options: options,
    attribs: {
      changedcallback: SpreadsheetControlSC.SettingsControls.PopupChangeCallback,
      panelobj: panelobj,
    },
  });
};

//
// SpreadsheetControlSC.SettingsControls.PopupListReset
//

/** @param {string} _ctrlname */
SpreadsheetControlSC.SettingsControls.PopupListReset = function (_ctrlname: any) {
  SpreadsheetControlSC.Popup.Reset("List");
};

SpreadsheetControlSC.SettingsControls.Controls.PopupList = {
  SetValue: SpreadsheetControlSC.SettingsControls.PopupListSetValue,
  GetValue: SpreadsheetControlSC.SettingsControls.PopupListGetValue,
  Initialize: SpreadsheetControlSC.SettingsControls.PopupListInitialize,
  OnReset: SpreadsheetControlSC.SettingsControls.PopupListReset,
  ChangedCallback: null,
};

//
// ColorChooser Control
//

/** @param {any} panelobj @param {string} ctrlname @param {any} value */
SpreadsheetControlSC.SettingsControls.ColorChooserSetValue = function (
  panelobj: any,
  ctrlname: any,
  value: any,
) {
  if (!value) {
    alert(ctrlname + " no value");
    return;
  }

  var sp = SocialCalc.Popup;

  if (!value.def) {
    sp.SetValue(panelobj[ctrlname].id, value.val);
  } else {
    sp.SetValue(panelobj[ctrlname].id, "");
  }
};

//
// SpreadsheetControlSC.SettingsControls.ColorChooserGetValue
//

/** @param {any} panelobj @param {string} ctrlname */
SpreadsheetControlSC.SettingsControls.ColorChooserGetValue = function (
  panelobj: any,
  ctrlname: any,
) {
  var value = SpreadsheetControlSC.Popup.GetValue(panelobj[ctrlname].id);
  if (value) {
    return { def: false, val: value };
  } else {
    return { def: true, val: 0 };
  }
};

//
// SpreadsheetControlSC.SettingsControls.ColorChooserInitialize
//

/** @param {any} panelobj @param {string} ctrlname */
SpreadsheetControlSC.SettingsControls.ColorChooserInitialize = function (
  panelobj: any,
  ctrlname: any,
) {
  SpreadsheetControlSC.Popup.Create("ColorChooser", panelobj[ctrlname].id, {});
  SpreadsheetControlSC.Popup.Initialize(panelobj[ctrlname].id, {
    attribs: {
      title: "&nbsp;",
      moveable: true,
      width: "106px",
      changedcallback: SpreadsheetControlSC.SettingsControls.PopupChangeCallback,
      panelobj: panelobj,
    },
  });
};

//
// SpreadsheetControlSC.SettingsControls.ColorChooserReset
//

/** @param {string} _ctrlname */
SpreadsheetControlSC.SettingsControls.ColorChooserReset = function (_ctrlname: any) {
  SpreadsheetControlSC.Popup.Reset("ColorChooser");
};

SpreadsheetControlSC.SettingsControls.Controls.ColorChooser = {
  SetValue: SpreadsheetControlSC.SettingsControls.ColorChooserSetValue,
  GetValue: SpreadsheetControlSC.SettingsControls.ColorChooserGetValue,
  Initialize: SpreadsheetControlSC.SettingsControls.ColorChooserInitialize,
  OnReset: SpreadsheetControlSC.SettingsControls.ColorChooserReset,
  ChangedCallback: null,
};

//
// SpreadsheetControlSC.SettingsControls.BorderSideSetValue
//

/** @param {any} panelobj @param {string} ctrlname @param {any} value */
SpreadsheetControlSC.SettingsControls.BorderSideSetValue = function (
  panelobj: any,
  ctrlname: any,
  value: any,
) {
  var ele, idname, parts;
  var idstart = panelobj[ctrlname].id;

  if (!value) {
    alert(ctrlname + " no value");
    return;
  }

  ele = /** @type {any} */ ((document as any).getElementById(idstart + "-onoff-bcb")); // border checkbox
  if (!ele) return;

  if (value.val) {
    // border does not use default: it looks only to the value currently
    ele.checked = true;
    ele.value = value.val;
    parts = value.val.match(/(\S+)\s+(\S+)\s+(\S.+)/);
    idname = idstart + "-color";
    SpreadsheetControlSC.Popup.SetValue(idname, parts[3]);
    SpreadsheetControlSC.Popup.SetDisabled(idname, false);
  } else {
    ele.checked = false;
    ele.value = value.val;
    idname = idstart + "-color";
    SpreadsheetControlSC.Popup.SetValue(idname, "");
    SpreadsheetControlSC.Popup.SetDisabled(idname, true);
  }
};

//
// SpreadsheetControlSC.SettingsControls.BorderSideGetValue
//

/** @param {any} panelobj @param {string} ctrlname */
SpreadsheetControlSC.SettingsControls.BorderSideGetValue = function (panelobj: any, ctrlname: any) {
  var ele, value;
  var idstart = panelobj[ctrlname].id;

  ele = /** @type {any} */ ((document as any).getElementById(idstart + "-onoff-bcb")); // border checkbox
  if (!ele) return;

  if (ele.checked) {
    // on
    value = SpreadsheetControlSC.Popup.GetValue(idstart + "-color");
    value = "1px solid " + (value || "rgb(0,0,0)");
    return { def: false, val: value };
  } else {
    // off
    return { def: false, val: "" };
  }
};

//
// SpreadsheetControlSC.SettingsControls.BorderSideInitialize
//

/** @param {any} panelobj @param {string} ctrlname */
SpreadsheetControlSC.SettingsControls.BorderSideInitialize = function (
  panelobj: any,
  ctrlname: any,
) {
  var idstart = panelobj[ctrlname].id;

  SpreadsheetControlSC.Popup.Create("ColorChooser", idstart + "-color", {});
  SpreadsheetControlSC.Popup.Initialize(idstart + "-color", {
    attribs: {
      title: "&nbsp;",
      width: "106px",
      moveable: true,
      changedcallback: SpreadsheetControlSC.SettingsControls.PopupChangeCallback,
      panelobj: panelobj,
    },
  });
};

//
// SocialCalc.SettingsControlOnchangeBorder = function(ele)
//

/** @param {any} ele */
SpreadsheetControlSC.SettingsControlOnchangeBorder = function (ele: any) {
  var sc = SocialCalc.SettingsControls;
  var panelobj = sc.CurrentPanel;

  var nameparts = ele.id.match(/(^.*-)(\w+)-(\w+)-(\w+)$/);
  if (!nameparts) return;
  var ctrlname = nameparts[2];
  var ctrlidsuffix = nameparts[4];
  var ctrltype = panelobj[ctrlname].type;

  switch (ctrlidsuffix) {
    case "bcb": // border checkbox
      if (ele.checked) {
        sc.Controls[ctrltype].SetValue(sc.CurrentPanel, ctrlname, {
          def: false,
          val: ele.value || "1px solid rgb(0,0,0)",
        });
      } else {
        sc.Controls[ctrltype].SetValue(sc.CurrentPanel, ctrlname, { def: false, val: "" });
      }
      break;
  }
};

SpreadsheetControlSC.SettingsControls.Controls.BorderSide = {
  SetValue: SpreadsheetControlSC.SettingsControls.BorderSideSetValue,
  GetValue: SpreadsheetControlSC.SettingsControls.BorderSideGetValue,
  OnClick: SpreadsheetControlSC.SettingsControls.ColorComboOnClick,
  Initialize: SpreadsheetControlSC.SettingsControls.BorderSideInitialize,
  InitialData: { thickness: "1 pixel:1px", style: "Solid:solid" },
  ChangedCallback: null,
};

SpreadsheetControlSC.SettingControlReset = function () {
  var sc = SocialCalc.SettingsControls;
  var ctrlname;

  for (ctrlname in sc.Controls) {
    if (sc.Controls[ctrlname].OnReset) sc.Controls[ctrlname].OnReset(ctrlname);
  }
};

/**********************
 *
 * CtrlSEditor implementation for editing SocialCalc.OtherSaveParts
 *
 */

// OtherSaveParts init via mutable bridge (see above)

/** @param {string} whichpart */
SpreadsheetControlSC.CtrlSEditor = function (whichpart: any) {
  var strtoedit, partname;
  if (whichpart.length > 0) {
    strtoedit = SocialCalc.special_chars(SocialCalc.OtherSaveParts[whichpart] || "");
  } else {
    strtoedit = "Listing of Parts\n";
    for (partname in SocialCalc.OtherSaveParts) {
      strtoedit += SocialCalc.special_chars(
        "\nPart: " + partname + "\n=====\n" + SocialCalc.OtherSaveParts[partname] + "\n",
      );
    }
  }
  var editbox = document.createElement("div");
  editbox.style.cssText =
    "position:absolute;z-index:500;width:300px;height:300px;left:100px;top:200px;border:1px solid black;background-color:#EEE;text-align:center;";
  editbox.id = "socialcalc-editbox";
  editbox.innerHTML =
    whichpart +
    '<br><br><textarea id="socialcalc-editbox-textarea" style="width:250px;height:200px;">' +
    strtoedit +
    "</textarea><br><br><input type=button " +
    "onclick=\"SocialCalc.CtrlSEditorDone ('socialcalc-editbox', '" +
    whichpart +
    '\');" value="OK">';
  document.body.appendChild(editbox);

  var ebta = /** @type {any} */ ((document as any).getElementById("socialcalc-editbox-textarea"));
  ebta.focus();
  SocialCalc.CmdGotFocus(ebta);
};

/** @param {string} idprefix @param {string} whichpart */
SpreadsheetControlSC.CtrlSEditorDone = function (idprefix: any, whichpart: any) {
  var edittextarea = /** @type {any} */ ((document as any).getElementById(idprefix + "-textarea"));
  var text = edittextarea.value;
  if (whichpart.length > 0) {
    if (text.length > 0) {
      SocialCalc.OtherSaveParts[whichpart] = text;
    } else {
      delete SocialCalc.OtherSaveParts[whichpart];
    }
  }

  var editbox = /** @type {any} */ ((document as any).getElementById(idprefix));
  SocialCalc.KeyboardFocus();
  editbox.parentNode.removeChild(editbox);
};
