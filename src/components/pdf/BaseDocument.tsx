// BaseDocument.tsx
import React from 'react';
import { Document, Page, View, Text, Image } from '@react-pdf/renderer';
import { styles } from './styles';
// REMOVE date-fns import here if unused
import logoBase64 from '../../assets/logo.png?base64'; // <-- embed as data URL

interface BaseDocumentProps {
  title: string;
  children: React.ReactNode;
  companyDetails: any;
  showFooter?: boolean;
}

const BaseDocument: React.FC<BaseDocumentProps> = ({
  title,
  children,
  companyDetails,
  showFooter = true,
}) => {
  // Use uploaded logo if set, else embedded base64
  const headerLogo = companyDetails?.logoUrl || logoBase64;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header} fixed>
          <View style={styles.headerLeft}>
            {headerLogo ? <Image src={headerLogo} style={styles.logo} /> : null}
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.companyName}>
              {companyDetails?.fullName || 'AIE Skyline Limited'}
            </Text>
            <Text style={styles.companyDetail}>
              {companyDetails?.officialAddress || 'N/A'}
            </Text>
            <Text style={styles.companyDetail}>
              Tel: {companyDetails?.phone || 'N/A'}
            </Text>
            <Text style={styles.companyDetail}>
              Email: {companyDetails?.email || 'N/A'}
            </Text>
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{title}</Text>
        </View>

        {/* Content */}
        <View style={styles.content}>{children}</View>

        {/* Footer */}
        {showFooter && (
          <View style={styles.footer} fixed>
            <Text style={styles.footerText}>
              LONDON TAXI ASSOCIATION | Registered in England and Wales | Company No. 11587523 Registered Office: United House, 39-41 North Road, London, N7 9DP
            </Text>
            <Text
              style={styles.footerText}
              render={({ pageNumber, totalPages }) =>
                `Page ${pageNumber} of ${totalPages}`
              }
            />
          </View>
        )}
      </Page>
    </Document>
  );
};

export default BaseDocument;
