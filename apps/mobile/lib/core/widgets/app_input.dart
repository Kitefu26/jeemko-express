import 'package:flutter/material.dart';
import '../../app/theme/app_tokens.dart';

class AppInput extends StatelessWidget {
  const AppInput({
    super.key,
    required this.label,
    this.hint,
    this.errorText,
    this.controller,
    this.onChanged,
    this.onSubmitted,
    this.obscureText = false,
    this.keyboardType,
    this.textInputAction,
    this.prefixIcon,
    this.suffixIcon,
    this.enabled = true,
    this.required = false,
    this.validator,
    this.autofillHints,
  });

  final String label;
  final String? hint;
  final String? errorText;
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final bool obscureText;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final Widget? prefixIcon;
  final Widget? suffixIcon;
  final bool enabled;
  final bool required;
  final FormFieldValidator<String>? validator;
  final Iterable<String>? autofillHints;

  @override
  Widget build(BuildContext context) {
    final hasError = errorText != null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (label.isNotEmpty) ...[
          RichText(
            text: TextSpan(
              style: TextStyle(
                fontSize: AppTokens.fontSizeSm,
                fontWeight: FontWeight.w600,
                color: AppTokens.text,
              ),
              children: [
                TextSpan(text: label),
                if (required)
                  TextSpan(
                    text: ' *',
                    style: TextStyle(color: AppTokens.error),
                  ),
              ],
            ),
          ),
          SizedBox(height: AppTokens.spacingXs),
        ],
        TextFormField(
          controller: controller,
          onChanged: onChanged,
          onFieldSubmitted: onSubmitted,
          obscureText: obscureText,
          keyboardType: keyboardType,
          textInputAction: textInputAction,
          enabled: enabled,
          validator: validator,
          autofillHints: autofillHints,
          style: TextStyle(
            fontSize: AppTokens.fontSizeBase,
            color: AppTokens.text,
          ),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: TextStyle(
              fontSize: AppTokens.fontSizeBase,
              color: AppTokens.muted,
            ),
            errorText: errorText,
            errorStyle: TextStyle(
              fontSize: AppTokens.fontSizeXs,
              color: AppTokens.error,
            ),
            filled: true,
            fillColor: enabled ? AppTokens.surface : AppTokens.background,
            contentPadding: EdgeInsets.symmetric(
              horizontal: AppTokens.spacingMd,
              vertical: AppTokens.spacingMd,
            ),
            prefixIcon: prefixIcon != null
                ? Padding(
                    padding: EdgeInsets.only(left: AppTokens.spacingMd, right: AppTokens.spacingSm),
                    child: IconTheme(
                      data: IconThemeData(
                        color: hasError ? AppTokens.error : AppTokens.muted,
                        size: 20,
                      ),
                      child: prefixIcon!,
                    ),
                  )
                : null,
            suffixIcon: suffixIcon != null
                ? Padding(
                    padding: EdgeInsets.only(right: AppTokens.spacingMd, left: AppTokens.spacingSm),
                    child: IconTheme(
                      data: IconThemeData(
                        color: hasError ? AppTokens.error : AppTokens.muted,
                        size: 20,
                      ),
                      child: suffixIcon!,
                    ),
                  )
                : null,
            border: _inputBorder(),
            enabledBorder: _inputBorder(),
            focusedBorder: _focusedBorder(),
            errorBorder: _errorBorder(),
            focusedErrorBorder: _focusedErrorBorder(),
            disabledBorder: _disabledBorder(),
          ),
        ),
      ],
    );
  }

  OutlineInputBorder _inputBorder() {
    return OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.border, width: 1),
    );
  }

  OutlineInputBorder _focusedBorder() {
    return OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.primarySoft, width: 1.5),
    );
  }

  OutlineInputBorder _errorBorder() {
    return OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.error, width: 1),
    );
  }

  OutlineInputBorder _focusedErrorBorder() {
    return OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.error, width: 1.5),
    );
  }

  OutlineInputBorder _disabledBorder() {
    return OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.border, width: 1),
    );
  }
}