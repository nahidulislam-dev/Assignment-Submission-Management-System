using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SchoolERP.Application.Common.helpers
{
    public static class FileValidation
    {
        public static readonly string[] AllowedImageTypes =
    [
        "image/jpeg",
    "image/png"
    
    ];

        // Used for Assignment/Submission attachments, which are typically
        // worksheets/answers rather than photos (unlike the Employee/Student
        // photo uploads, which stay image-only via IsValidImage above).
        public static readonly string[] AllowedDocumentTypes =
    [
        "image/jpeg",
        "image/png",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain",
        "application/zip",
    ];

        public static bool IsValidImage(string contentType)
        {
            return AllowedImageTypes.Contains(contentType.ToLower());
        }

        public static bool IsValidDocument(string contentType)
        {
            return AllowedDocumentTypes.Contains(contentType.ToLower());
        }

        public static bool IsValidSize(long size, int maxMB = 10)
        {
            return size <= maxMB * 1024 * 1024;
        }
    }
}
