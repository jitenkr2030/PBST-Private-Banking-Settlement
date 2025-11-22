/**
 * ISO 20022 Message Handler
 * 
 * Generates and parses ISO 20022 financial messages
 * Supported types: pacs.008 (Payment Initiation), pacs.002 (Payment Status Report)
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

const { create } = require('xmlbuilder2');
const { XMLParser } = require('fast-xml-parser');

class ISO20022Handler {
    constructor() {
        this.parser = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: '@_'
        });
    }

    // ==================== PACS.008 - PAYMENT INITIATION ====================

    /**
     * Generate pacs.008.001.08 - FIToFICustomerCreditTransfer
     * (Inter-bank payment initiation message)
     */
    generatePacs008(data) {
        const {
            msgId,
            creationDateTime,
            numberOfTxs,
            controlSum,
            initiatingParty,
            debtorAgent,
            creditorAgent,
            debtor,
            creditor,
            amount,
            currency,
            endToEndId,
            instructionId,
            remittanceInfo
        } = data;

        const doc = create({ version: '1.0', encoding: 'UTF-8' })
            .ele('Document', {
                'xmlns': 'urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08',
                'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance'
            })
                .ele('FIToFICstmrCdtTrf')
                    // Group Header
                    .ele('GrpHdr')
                        .ele('MsgId').txt(msgId).up()
                        .ele('CreDtTm').txt(creationDateTime).up()
                        .ele('NbOfTxs').txt(numberOfTxs.toString()).up()
                        .ele('CtrlSum').txt(controlSum.toFixed(2)).up()
                        .ele('TtlIntrBkSttlmAmt', { Ccy: currency })
                            .txt(controlSum.toFixed(2)).up()
                        .ele('IntrBkSttlmDt').txt(new Date().toISOString().split('T')[0]).up()
                        .ele('SttlmInf')
                            .ele('SttlmMtd').txt('CLRG').up() // Clearing
                        .up()
                        .ele('InstgAgt')
                            .ele('FinInstnId')
                                .ele('BICFI').txt(debtorAgent.bicfi).up()
                            .up()
                        .up()
                        .ele('InstdAgt')
                            .ele('FinInstnId')
                                .ele('BICFI').txt(creditorAgent.bicfi).up()
                            .up()
                        .up()
                    .up()
                    // Credit Transfer Transaction Information
                    .ele('CdtTrfTxInf')
                        .ele('PmtId')
                            .ele('InstrId').txt(instructionId || msgId).up()
                            .ele('EndToEndId').txt(endToEndId).up()
                            .ele('TxId').txt(msgId).up()
                        .up()
                        .ele('IntrBkSttlmAmt', { Ccy: currency })
                            .txt(amount.toFixed(2)).up()
                        .ele('IntrBkSttlmDt').txt(new Date().toISOString().split('T')[0]).up()
                        .ele('ChrgBr').txt('SLEV').up(); // Shared charges

        // Add debtor if provided
        if (debtor) {
            doc.ele('Dbtr')
                .ele('Nm').txt(debtor.name).up();
            if (debtor.account) {
                doc.ele('Id')
                    .ele('OrgId')
                        .ele('Othr')
                            .ele('Id').txt(debtor.account).up()
                        .up()
                    .up()
                .up();
            }
            doc.up();
        }

        // Debtor Agent
        doc.ele('DbtrAgt')
            .ele('FinInstnId')
                .ele('BICFI').txt(debtorAgent.bicfi).up()
            .up()
        .up();

        // Creditor Agent
        doc.ele('CdtrAgt')
            .ele('FinInstnId')
                .ele('BICFI').txt(creditorAgent.bicfi).up()
            .up()
        .up();

        // Add creditor if provided
        if (creditor) {
            doc.ele('Cdtr')
                .ele('Nm').txt(creditor.name).up();
            if (creditor.account) {
                doc.ele('Id')
                    .ele('OrgId')
                        .ele('Othr')
                            .ele('Id').txt(creditor.account).up()
                        .up()
                    .up()
                .up();
            }
            doc.up();
        }

        // Add remittance information if provided
        if (remittanceInfo) {
            doc.ele('RmtInf')
                .ele('Ustrd').txt(remittanceInfo).up()
            .up();
        }

        const xml = doc.end({ prettyPrint: true });

        return {
            messageType: 'pacs.008.001.08',
            messageId: msgId,
            xml,
            createdAt: new Date().toISOString()
        };
    }

    // ==================== PACS.002 - PAYMENT STATUS REPORT ====================

    /**
     * Generate pacs.002.001.10 - FIToFIPaymentStatusReport
     * (Payment status notification - accepted, rejected, completed)
     */
    generatePacs002(data) {
        const {
            msgId,
            creationDateTime,
            originalMsgId,
            originalMsgNameId,
            groupStatus,
            statusReason,
            statusReasonCode
        } = data;

        const doc = create({ version: '1.0', encoding: 'UTF-8' })
            .ele('Document', {
                'xmlns': 'urn:iso:std:iso:20022:tech:xsd:pacs.002.001.10',
                'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance'
            })
                .ele('FIToFIPmtStsRpt')
                    // Group Header
                    .ele('GrpHdr')
                        .ele('MsgId').txt(msgId).up()
                        .ele('CreDtTm').txt(creationDateTime).up()
                    .up()
                    // Original Group Information and Status
                    .ele('OrgnlGrpInfAndSts')
                        .ele('OrgnlMsgId').txt(originalMsgId).up()
                        .ele('OrgnlMsgNmId').txt(originalMsgNameId).up()
                        .ele('GrpSts').txt(groupStatus).up(); // ACCP, ACSC, RJCT, PDNG

        // Add status reason if provided
        if (statusReason || statusReasonCode) {
            doc.ele('StsRsnInf');
            if (statusReasonCode) {
                doc.ele('Rsn')
                    .ele('Cd').txt(statusReasonCode).up()
                .up();
            }
            if (statusReason) {
                doc.ele('AddtlInf').txt(statusReason).up();
            }
            doc.up();
        }

        const xml = doc.end({ prettyPrint: true });

        return {
            messageType: 'pacs.002.001.10',
            messageId: msgId,
            originalMessageId: originalMsgId,
            status: groupStatus,
            xml,
            createdAt: new Date().toISOString()
        };
    }

    // ==================== PACS.004 - PAYMENT RETURN ====================

    /**
     * Generate pacs.004.001.09 - PaymentReturn
     * (Return of payment - refund/reversal)
     */
    generatePacs004(data) {
        const {
            msgId,
            creationDateTime,
            numberOfTxs,
            controlSum,
            currency,
            originalMsgId,
            originalEndToEndId,
            returnAmount,
            returnReason,
            returnReasonCode,
            debtorAgent,
            creditorAgent
        } = data;

        const doc = create({ version: '1.0', encoding: 'UTF-8' })
            .ele('Document', {
                'xmlns': 'urn:iso:std:iso:20022:tech:xsd:pacs.004.001.09',
                'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance'
            })
                .ele('PmtRtr')
                    // Group Header
                    .ele('GrpHdr')
                        .ele('MsgId').txt(msgId).up()
                        .ele('CreDtTm').txt(creationDateTime).up()
                        .ele('NbOfTxs').txt(numberOfTxs.toString()).up()
                        .ele('CtrlSum').txt(controlSum.toFixed(2)).up()
                        .ele('InstgAgt')
                            .ele('FinInstnId')
                                .ele('BICFI').txt(creditorAgent.bicfi).up()
                            .up()
                        .up()
                        .ele('InstdAgt')
                            .ele('FinInstnId')
                                .ele('BICFI').txt(debtorAgent.bicfi).up()
                            .up()
                        .up()
                    .up()
                    // Transaction Information
                    .ele('TxInf')
                        .ele('RtrId').txt(msgId).up()
                        .ele('OrgnlGrpInf')
                            .ele('OrgnlMsgId').txt(originalMsgId).up()
                            .ele('OrgnlMsgNmId').txt('pacs.008.001.08').up()
                        .up()
                        .ele('OrgnlEndToEndId').txt(originalEndToEndId).up()
                        .ele('RtrdIntrBkSttlmAmt', { Ccy: currency })
                            .txt(returnAmount.toFixed(2)).up()
                        .ele('RtrRsnInf')
                            .ele('Rsn')
                                .ele('Cd').txt(returnReasonCode || 'CUST').up() // Customer request
                            .up()
                            .ele('AddtlInf').txt(returnReason).up()
                        .up()
                    .up();

        const xml = doc.end({ prettyPrint: true });

        return {
            messageType: 'pacs.004.001.09',
            messageId: msgId,
            originalMessageId: originalMsgId,
            xml,
            createdAt: new Date().toISOString()
        };
    }

    // ==================== PARSING ====================

    /**
     * Parse ISO 20022 XML message
     */
    parseMessage(xmlString) {
        try {
            const parsed = this.parser.parse(xmlString);

            // Detect message type
            const document = parsed.Document;
            let messageType = null;
            let messageData = null;

            if (document.FIToFICstmrCdtTrf) {
                messageType = 'pacs.008';
                messageData = this.parsePacs008(document.FIToFICstmrCdtTrf);
            } else if (document.FIToFIPmtStsRpt) {
                messageType = 'pacs.002';
                messageData = this.parsePacs002(document.FIToFIPmtStsRpt);
            } else if (document.PmtRtr) {
                messageType = 'pacs.004';
                messageData = this.parsePacs004(document.PmtRtr);
            } else {
                throw new Error('Unsupported ISO 20022 message type');
            }

            return {
                messageType,
                messageData,
                rawXml: xmlString
            };
        } catch (error) {
            throw new Error(`Failed to parse ISO 20022 message: ${error.message}`);
        }
    }

    /**
     * Parse pacs.008 message
     */
    parsePacs008(message) {
        const grpHdr = message.GrpHdr;
        const cdtTrfTxInf = message.CdtTrfTxInf;

        return {
            messageId: grpHdr.MsgId,
            creationDateTime: grpHdr.CreDtTm,
            numberOfTxs: parseInt(grpHdr.NbOfTxs),
            controlSum: parseFloat(grpHdr.CtrlSum),
            currency: cdtTrfTxInf.IntrBkSttlmAmt?.['@_Ccy'] || 'INR',
            amount: parseFloat(cdtTrfTxInf.IntrBkSttlmAmt?.['#text'] || cdtTrfTxInf.IntrBkSttlmAmt),
            endToEndId: cdtTrfTxInf.PmtId.EndToEndId,
            transactionId: cdtTrfTxInf.PmtId.TxId,
            debtorAgent: grpHdr.InstgAgt?.FinInstnId?.BICFI,
            creditorAgent: grpHdr.InstdAgt?.FinInstnId?.BICFI,
            debtor: cdtTrfTxInf.Dbtr ? {
                name: cdtTrfTxInf.Dbtr.Nm,
                account: cdtTrfTxInf.Dbtr.Id?.OrgId?.Othr?.Id
            } : null,
            creditor: cdtTrfTxInf.Cdtr ? {
                name: cdtTrfTxInf.Cdtr.Nm,
                account: cdtTrfTxInf.Cdtr.Id?.OrgId?.Othr?.Id
            } : null,
            remittanceInfo: cdtTrfTxInf.RmtInf?.Ustrd
        };
    }

    /**
     * Parse pacs.002 message
     */
    parsePacs002(message) {
        const grpHdr = message.GrpHdr;
        const orgnlGrpInfAndSts = message.OrgnlGrpInfAndSts;

        return {
            messageId: grpHdr.MsgId,
            creationDateTime: grpHdr.CreDtTm,
            originalMessageId: orgnlGrpInfAndSts.OrgnlMsgId,
            originalMessageNameId: orgnlGrpInfAndSts.OrgnlMsgNmId,
            groupStatus: orgnlGrpInfAndSts.GrpSts,
            statusReason: orgnlGrpInfAndSts.StsRsnInf?.AddtlInf,
            statusReasonCode: orgnlGrpInfAndSts.StsRsnInf?.Rsn?.Cd
        };
    }

    /**
     * Parse pacs.004 message
     */
    parsePacs004(message) {
        const grpHdr = message.GrpHdr;
        const txInf = message.TxInf;

        return {
            messageId: grpHdr.MsgId,
            creationDateTime: grpHdr.CreDtTm,
            numberOfTxs: parseInt(grpHdr.NbOfTxs),
            controlSum: parseFloat(grpHdr.CtrlSum),
            returnId: txInf.RtrId,
            originalMessageId: txInf.OrgnlGrpInf.OrgnlMsgId,
            originalEndToEndId: txInf.OrgnlEndToEndId,
            currency: txInf.RtrdIntrBkSttlmAmt?.['@_Ccy'] || 'INR',
            returnAmount: parseFloat(txInf.RtrdIntrBkSttlmAmt?.['#text'] || txInf.RtrdIntrBkSttlmAmt),
            returnReason: txInf.RtrRsnInf?.AddtlInf,
            returnReasonCode: txInf.RtrRsnInf?.Rsn?.Cd
        };
    }

    // ==================== VALIDATION ====================

    /**
     * Validate ISO 20022 message structure
     */
    validateMessage(xmlString) {
        try {
            const parsed = this.parseMessage(xmlString);
            
            // Basic validation
            if (!parsed.messageType) {
                return {
                    valid: false,
                    errors: ['Message type not recognized']
                };
            }

            if (!parsed.messageData.messageId) {
                return {
                    valid: false,
                    errors: ['Message ID is required']
                };
            }

            // Type-specific validation
            const errors = [];

            if (parsed.messageType === 'pacs.008') {
                if (!parsed.messageData.amount || parsed.messageData.amount <= 0) {
                    errors.push('Invalid amount');
                }
                if (!parsed.messageData.debtorAgent || !parsed.messageData.creditorAgent) {
                    errors.push('Debtor and creditor agents are required');
                }
            }

            if (parsed.messageType === 'pacs.002') {
                if (!parsed.messageData.originalMessageId) {
                    errors.push('Original message ID is required');
                }
                if (!parsed.messageData.groupStatus) {
                    errors.push('Group status is required');
                }
            }

            return {
                valid: errors.length === 0,
                errors,
                messageType: parsed.messageType,
                messageId: parsed.messageData.messageId
            };
        } catch (error) {
            return {
                valid: false,
                errors: [error.message]
            };
        }
    }

    // ==================== UTILITIES ====================

    /**
     * Get message type from XML
     */
    getMessageType(xmlString) {
        try {
            const parsed = this.parser.parse(xmlString);
            const document = parsed.Document;

            if (document.FIToFICstmrCdtTrf) return 'pacs.008';
            if (document.FIToFIPmtStsRpt) return 'pacs.002';
            if (document.PmtRtr) return 'pacs.004';

            return 'UNKNOWN';
        } catch (error) {
            return 'INVALID';
        }
    }

    /**
     * Convert ISO 20022 status codes to human-readable
     */
    getStatusDescription(statusCode) {
        const statusMap = {
            // Payment status codes (pacs.002)
            'ACCP': 'Accepted - Customer Credit',
            'ACSC': 'Accepted - Settlement Completed',
            'ACSP': 'Accepted - Settlement in Process',
            'ACTC': 'Accepted - Technical Validation',
            'ACWC': 'Accepted - With Changes',
            'PDNG': 'Pending',
            'RJCT': 'Rejected',
            
            // Return reason codes (pacs.004)
            'AC01': 'Incorrect Account Number',
            'AC04': 'Closed Account Number',
            'AC06': 'Blocked Account',
            'AG01': 'Transaction Forbidden',
            'AG02': 'Invalid Bank Operation Code',
            'AM05': 'Duplication',
            'BE05': 'Unrecognized Initiating Party',
            'CUST': 'Requested by Customer',
            'DUPL': 'Duplicate Payment',
            'FOCR': 'Following Cancellation Request',
            'FRAD': 'Fraudulent Originated Credit Transfer',
            'MS03': 'Not Specified Reason Agent Generated',
            'NOAS': 'No Answer from Customer',
            'RC01': 'Bank Identifier Incorrect',
            'TECH': 'Technical Problem',
            'TM01': 'Invalid Cut-off Time'
        };

        return statusMap[statusCode] || statusCode;
    }
}

module.exports = ISO20022Handler;
