ALTER TABLE public.bookings
  ADD COLUMN hotel_name text,
  ADD COLUMN hotel_check_in date,
  ADD COLUMN hotel_check_out date;

CREATE OR REPLACE FUNCTION public.create_booking_with_hotel(
  _org uuid,
  _client_id uuid,
  _passenger_id uuid DEFAULT NULL,
  _airline_id uuid DEFAULT NULL,
  _pnr text DEFAULT NULL,
  _gds text DEFAULT NULL,
  _cabin_class public.cabin_class DEFAULT 'economy',
  _trip_type public.trip_type DEFAULT 'oneway',
  _origin text DEFAULT NULL,
  _destination text DEFAULT NULL,
  _pax integer DEFAULT 1,
  _booking_date date DEFAULT current_date,
  _departure_date date DEFAULT NULL,
  _return_date date DEFAULT NULL,
  _hold_deadline timestamptz DEFAULT NULL,
  _quoted_fare numeric DEFAULT 0,
  _estimated_cost numeric DEFAULT 0,
  _status public.booking_status DEFAULT 'inquiry',
  _remarks text DEFAULT NULL,
  _hotel_name text DEFAULT NULL,
  _hotel_check_in date DEFAULT NULL,
  _hotel_check_out date DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_booking_id uuid;
BEGIN
  v_booking_id := public.create_booking(
    _org => _org,
    _client_id => _client_id,
    _passenger_id => _passenger_id,
    _airline_id => _airline_id,
    _pnr => _pnr,
    _gds => _gds,
    _cabin_class => _cabin_class,
    _trip_type => _trip_type,
    _origin => _origin,
    _destination => _destination,
    _pax => _pax,
    _booking_date => _booking_date,
    _departure_date => _departure_date,
    _return_date => _return_date,
    _hold_deadline => _hold_deadline,
    _quoted_fare => _quoted_fare,
    _estimated_cost => _estimated_cost,
    _status => _status,
    _remarks => _remarks
  );

  IF nullif(trim(_hotel_name), '') IS NOT NULL
     OR _hotel_check_in IS NOT NULL
     OR _hotel_check_out IS NOT NULL THEN
    UPDATE public.bookings
       SET hotel_name = nullif(trim(_hotel_name), ''),
           hotel_check_in = _hotel_check_in,
           hotel_check_out = _hotel_check_out
     WHERE id = v_booking_id
       AND organization_id = _org;

    INSERT INTO public.audit_logs (
      organization_id, user_id, action, entity_type, entity_id, new_data
    ) VALUES (
      _org, auth.uid(), 'booking.hotel_details_added', 'bookings', v_booking_id,
      jsonb_build_object(
        'hotel_name', nullif(trim(_hotel_name), ''),
        'hotel_check_in', _hotel_check_in,
        'hotel_check_out', _hotel_check_out
      )
    );
  END IF;

  RETURN v_booking_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_booking_with_hotel(uuid, uuid, uuid, uuid, text, text, public.cabin_class, public.trip_type, text, text, integer, date, date, date, timestamptz, numeric, numeric, public.booking_status, text, text, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_booking_with_hotel(uuid, uuid, uuid, uuid, text, text, public.cabin_class, public.trip_type, text, text, integer, date, date, date, timestamptz, numeric, numeric, public.booking_status, text, text, date, date) TO authenticated, service_role;