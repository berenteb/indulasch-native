const themeColor = '#52155a';
const themeColorDark = '#97739c';

export default {
  light: {
    theme: themeColor,
    primaryText: '#343434',
    secondaryText: '#808080',
    contentBackground: '#FFFFFF',
    homeBackground: '#F5F5DC',
    screenBackground: '#EDF2F7',
    sheetBackground: '#EDF2F7',
    sheetContentBackground: '#FFFFFF',
    tint: themeColor,
    red: '#E53E3E',
    green: '#38A169',
  },
  dark: {
    theme: themeColorDark,
    primaryText: '#FFFFFF',
    secondaryText: '#808080',
    contentBackground: '#161B1E',
    homeBackground: '#000000',
    screenBackground: '#000000',
    // Lighter than the screen, so the edge of a sheet is visible over it.
    sheetBackground: '#161B1E',
    sheetContentBackground: '#262D31',
    tint: themeColorDark,
    red: '#F56565',
    green: '#68D391',
  },
};
