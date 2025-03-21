import { Attachment, BodyType, EmailAddress, Message, Recipient } from "@microsoft/microsoft-graph-types";

export class EmailBuilder {
    private contentType: BodyType = "html";
    private readonly recipients: Recipient[] = [];
    private readonly attachments: Attachment[] = [];
    private subject: string = "";
    private content: string = "";
    private placeholders: Record<string, string> = {};

    addRecipient(email: EmailAddress): this {
        this.recipients.push({ emailAddress: email });
        return this;
    }

    addRecipients(emails: Recipient[]): this {
        this.recipients.push(...emails);
        return this;
    }
    addAttachments(attachments: Attachment[]): this {
        this.attachments.push(...attachments);
        return this;
    }

    setSubject(subject: string): this {
        this.subject = subject;
        return this;
    }

    setContent(content: string): this {
        this.content = content;
        return this;
    }

    setContentType(contentType: BodyType): this {
        this.contentType = contentType;
        return this;
    }

    replaceTag(tag: string, value: string): this {
        this.placeholders[tag] = value;
        return this;
    }

    build(): Message {
        let finalSubject = this.subject;
        let finalContent = this.content;
        for (const [tag, value] of Object.entries(this.placeholders)) {
            finalContent = finalContent.replace(new RegExp(`{{${tag}}}`, "g"), value);
            finalSubject = finalSubject.replace(new RegExp(`{{${tag}}}`, "g"), value);
        }
        return {
            toRecipients: this.recipients,
            subject: finalSubject,
            body: {
                content: finalContent,
                contentType: this.contentType
            },
            attachments: this.attachments
        };
    }
}
